import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

// Map Delhivery webhook status to our internal order status
function mapDelhiveryStatus(delhiveryStatus: string): string | null {
  if (!delhiveryStatus) return null;
  const s = delhiveryStatus.toLowerCase().trim();

  if (s.includes('pending') || s.includes('created')) return 'Confirmed';
  if (s.includes('in transit')) return 'In Transit';
  if (s.includes('out for delivery')) return 'Out for Delivery';
  if (s.includes('delivered')) return 'Delivered';
  if (s.includes('rto') || s.includes('return')) return 'RTO';
  if (s.includes('cancelled') || s.includes('canceled')) return 'Cancelled';
  if (s.includes('picked up') || s.includes('picked-up') || s.includes('pickup')) return 'Shipped';

  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Load Delhivery API token (for optional webhook verification)
    const { data: tokenRow } = await supabaseAdmin
      .from('payment_config')
      .select('value')
      .eq('key', 'delhivery_api_token')
      .maybeSingle();

    const API_TOKEN = tokenRow?.value || '';

    // Delhivery webhooks can send data as JSON or form-encoded
    let payload: any;
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      payload = await req.json();
    } else {
      const text = await req.text();
      try {
        payload = JSON.parse(text);
      } catch {
        // Try form-encoded
        const params = new URLSearchParams(text);
        payload = Object.fromEntries(params.entries());
        if (payload.data) {
          try { payload = JSON.parse(payload.data); } catch { /* keep as-is */ }
        }
      }
    }

    console.log(`[delhivery-webhook] Received webhook: ${JSON.stringify(payload).slice(0, 1000)}`);

    // Delhivery webhook payload structure varies; extract waybill and status
    // Common formats:
    // 1. { waybill: "...", status: "...", ... }
    // 2. { shipments: [{ waybill: "...", status: "..." }] }
    // 3. { ShipmentData: [{ Shipment: { AWB: "...", Status: "..." } }] }

    let waybill: string | null = null;
    let status: string | null = null;
    let location: string | null = null;
    let remark: string | null = null;
    let eventTime: string | null = null;

    if (payload?.waybill) {
      waybill = payload.waybill;
      status = payload.status || payload.State || '';
      location = payload.location || '';
      remark = payload.remark || payload.comment || '';
      eventTime = payload.scan_datetime || payload.timestamp || new Date().toISOString();
    } else if (payload?.shipments?.[0]) {
      const s = payload.shipments[0];
      waybill = s.waybill || s.awb || '';
      status = s.status || s.State || '';
      location = s.location || '';
      remark = s.remark || '';
      eventTime = s.scan_datetime || new Date().toISOString();
    } else if (payload?.ShipmentData?.[0]?.Shipment) {
      const s = payload.ShipmentData[0].Shipment;
      waybill = s.AWB || s.Waybill || '';
      status = s.Status || '';
      location = s.Location || '';
      remark = s.Remark || '';
      eventTime = s.ScanDateTime || new Date().toISOString();
    }

    if (!waybill) {
      console.error('[delhivery-webhook] No waybill found in payload');
      return new Response(
        JSON.stringify({ error: 'No waybill in payload' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Find the order by waybill
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('id, status, delhivery_waybill')
      .eq('delhivery_waybill', waybill)
      .maybeSingle();

    if (orderErr || !order) {
      console.error(`[delhivery-webhook] No order found for waybill ${waybill}`);
      return new Response(
        JSON.stringify({ error: 'Order not found for waybill' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Store the tracking event
    await supabaseAdmin.from('delhivery_tracking_events').insert({
      order_id: order.id,
      waybill,
      status: status || '',
      location: location || '',
      remark: remark || '',
      event_time: eventTime,
      raw_payload: payload,
    });

    // Update order status
    const mappedStatus = mapDelhiveryStatus(status || '');
    if (mappedStatus && mappedStatus !== order.status) {
      console.log(`[delhivery-webhook] Updating order ${order.id} status: ${order.status} -> ${mappedStatus}`);
      await supabaseAdmin
        .from('orders')
        .update({
          delhivery_status: status,
          status: mappedStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id);
    } else if (status && status !== order.delhivery_status) {
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_status: status, updated_at: new Date().toISOString() })
        .eq('id', order.id);
    }

    console.log(`[delhivery-webhook] Processed webhook for waybill ${waybill}, status: ${status}`);

    return new Response(
      JSON.stringify({ success: true, waybill, status }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error(`[delhivery-webhook] Unexpected error: ${error.message}`);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
