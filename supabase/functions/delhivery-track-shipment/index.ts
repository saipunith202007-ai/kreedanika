import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const DELHIVERY_BASE = 'https://track.delhivery.com';

// Map Delhivery status to our internal order status
function mapDelhiveryStatus(delhiveryStatus: unknown): string | null {
  if (!delhiveryStatus) return null;
  const str = typeof delhiveryStatus === 'string'
    ? delhiveryStatus
    : String(delhiveryStatus);
  const s = str.toLowerCase().trim();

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

    // Load Delhivery API token
    const { data: tokenRow } = await supabaseAdmin
      .from('payment_config')
      .select('value')
      .eq('key', 'delhivery_api_token')
      .maybeSingle();

    if (!tokenRow?.value) {
      console.error('[delhivery-track-shipment] API token not configured');
      return new Response(
        JSON.stringify({ error: 'Delhivery API token not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const API_TOKEN = tokenRow.value;

    // Auth check
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid request body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const { order_id } = body || {};
    if (!order_id) {
      return new Response(
        JSON.stringify({ error: 'order_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch order to get waybill
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .select('id, user_id, delhivery_waybill, delhivery_status, status')
      .eq('id', order_id)
      .maybeSingle();

    if (orderErr || !order) {
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the user owns this order (or is admin)
    if (order.user_id !== user.id) {
      const { data: adminCheck } = await supabaseAdmin
        .from('admin_users')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();
      if (!adminCheck) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    if (!order.delhivery_waybill) {
      return new Response(
        JSON.stringify({ error: 'No shipment has been created for this order yet' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const waybill = order.delhivery_waybill;

    // Delhivery Tracking API
    // GET /api/v1/packages/json/?waybill=<waybill>
    const apiUrl = `${DELHIVERY_BASE}/api/v1/packages/json/?waybill=${waybill}`;
    console.log(`[delhivery-track-shipment] Tracking waybill: ${waybill}`);

    let delhiveryRes: Response;
    try {
      delhiveryRes = await fetch(apiUrl, {
        headers: {
          'Authorization': `Token ${API_TOKEN}`,
          'Accept': 'application/json',
        },
      });
    } catch (fetchErr) {
      console.error(`[delhivery-track-shipment] Fetch to Delhivery failed: ${(fetchErr as Error).message}`);
      return new Response(
        JSON.stringify({
          waybill,
          status: order.delhivery_status || 'Unknown',
          order_status: order.status,
          tracking_history: [],
          message: 'Tracking service is temporarily unavailable. Please try again later.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const responseText = await delhiveryRes.text();

    if (!delhiveryRes.ok) {
      console.error(`[delhivery-track-shipment] Delhivery API error ${delhiveryRes.status}: ${responseText.slice(0, 500)}`);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch tracking from Delhivery' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let data: any;
    try {
      data = JSON.parse(responseText);
    } catch (parseErr) {
      console.error(`[delhivery-track-shipment] Failed to parse Delhivery response as JSON: ${(parseErr as Error).message}`);
      console.error(`[delhivery-track-shipment] Raw response (first 500 chars): ${responseText.slice(0, 500)}`);
      return new Response(
        JSON.stringify({
          waybill,
          status: order.delhivery_status || 'Unknown',
          order_status: order.status,
          tracking_history: [],
          message: 'Tracking data is not available yet.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse tracking data - Delhivery returns package data with status and scan details
    const packageData = data?.packages?.[0] || data?.ShipmentData?.[0]?.Shipment || null;

    if (!packageData) {
      return new Response(
        JSON.stringify({
          waybill,
          status: order.delhivery_status || 'Unknown',
          tracking_history: [],
          message: 'No tracking data available yet',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delhivery returns status in different formats depending on the endpoint:
    //   - packages/json: { status: "In Transit" } (string)
    //   - ShipmentData:  { Status: { Status: "In Transit", StatusDateTime: "..." } } (object)
    // Extract a plain string in both cases.
    const rawStatus = packageData?.status ?? packageData?.Status ?? 'Unknown';
    const delhiveryStatus = typeof rawStatus === 'string'
      ? rawStatus
      : (rawStatus?.Status ?? rawStatus?.status ?? 'Unknown');
    const scansRaw = packageData?.scans || packageData?.Scans || [];
    const scans = Array.isArray(scansRaw) ? scansRaw : [];

    // Build tracking history from scans
    const trackingHistory = scans.map((scan: any) => {
      const scanStatusRaw = scan?.status ?? scan?.Status ?? '';
      const scanStatus = typeof scanStatusRaw === 'string'
        ? scanStatusRaw
        : (scanStatusRaw?.Status ?? scanStatusRaw?.status ?? String(scanStatusRaw ?? ''));
      return {
        scan_datetime: scan?.scan_datetime || scan?.ScanDateTime || null,
        scan_type: scan?.scan_type || scan?.ScanType || '',
        status: scanStatus,
        location: scan?.location || scan?.Location || '',
        remark: scan?.remark || scan?.Remark || scan?.instructions || '',
      };
    });

    // Update order with latest Delhivery status
    const mappedStatus = mapDelhiveryStatus(delhiveryStatus);
    if (mappedStatus && mappedStatus !== order.status) {
      console.log(`[delhivery-track-shipment] Updating order ${order_id} status: ${order.status} -> ${mappedStatus}`);
      await supabaseAdmin
        .from('orders')
        .update({
          delhivery_status: delhiveryStatus,
          status: mappedStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order_id);
    } else if (delhiveryStatus !== order.delhivery_status) {
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_status: delhiveryStatus, updated_at: new Date().toISOString() })
        .eq('id', order_id);
    }

    return new Response(
      JSON.stringify({
        waybill,
        status: delhiveryStatus,
        order_status: mappedStatus || order.status,
        tracking_history: trackingHistory,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error(`[delhivery-track-shipment] Unexpected error: ${(error as Error)?.message ?? String(error)}`);
    console.error(`[delhivery-track-shipment] Error stack: ${(error as Error)?.stack ?? 'N/A'}`);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: (error as Error)?.message ?? 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
