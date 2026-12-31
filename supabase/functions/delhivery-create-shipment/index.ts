import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const DELHIVERY_BASE = 'https://track.delhivery.com';

/**
 * Normalize a pincode value that may be a number, contain whitespace,
 * or have stray non-numeric characters. Returns a pure 6-digit string
 * or null if the value cannot be salvaged.
 */
function normalizePincode(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str) return null;
  const digits = str.replace(/\D/g, '');
  if (!/^\d{6}$/.test(digits)) return null;
  return digits;
}

/**
 * Parse the Delhivery pincode serviceability response.
 *
 * Actual Delhivery response format:
 *   { "delivery_codes": [ { "postal_code": { "pin": 110017, "pre_paid": "Y", "cash": "Y", "pickup": "Y" } } ] }
 *
 * Key field names (Delhivery uses "cash" for COD, NOT "cod"):
 *   pre_paid = "Y"/"N" for prepaid availability
 *   cash    = "Y"/"N" for COD availability
 *   pickup  = "Y"/"N" for reverse pickup
 *
 * Returns null when the API call itself fails (so callers can
 * distinguish "API error" from "pincode not serviceable").
 */
function parseServiceability(data: unknown): { serviceable: boolean; cod: boolean; prepaid: boolean } | null {
  try {
    const deliveryCodes = (data as any)?.delivery_codes;
    if (!Array.isArray(deliveryCodes)) {
      if (deliveryCodes && typeof deliveryCodes === 'object') {
        const entries = Object.values(deliveryCodes);
        if (entries.length === 0) return { serviceable: false, cod: false, prepaid: false };
        const first = entries[0] as any;
        const pc = first?.postal_code ?? first;
        return {
          serviceable: true,
          cod: pc?.cash === 'Y' || pc?.cash === true || pc?.cod === 'Y' || pc?.cod === true,
          prepaid: pc?.pre_paid === 'Y' || pc?.pre_paid === true,
        };
      }
      return null;
    }
    if (deliveryCodes.length === 0) {
      return { serviceable: false, cod: false, prepaid: false };
    }
    const postalCode = deliveryCodes[0]?.postal_code ?? deliveryCodes[0];
    return {
      serviceable: true,
      cod: postalCode?.cash === 'Y' || postalCode?.cash === true || postalCode?.cod === 'Y' || postalCode?.cod === true,
      prepaid: postalCode?.pre_paid === 'Y' || postalCode?.pre_paid === true,
    };
  } catch {
    return null;
  }
}

/**
 * Check Delhivery pincode serviceability before creating a shipment.
 * Returns { serviceable, cod, prepaid } or null if the check itself fails.
 */
async function checkPincodeServiceability(
  pincode: string,
  apiToken: string
): Promise<{ serviceable: boolean; cod: boolean; prepaid: boolean } | null> {
  try {
    const apiUrl = `${DELHIVERY_BASE}/c/api/pin-codes/json/?filter_codes=${pincode}`;
    console.log(`[delhivery-create-shipment] Serviceability check for pincode ${pincode} | endpoint: ${apiUrl}`);
    const res = await fetch(apiUrl, {
      headers: {
        'Authorization': `Token ${apiToken}`,
        'Accept': 'application/json',
      },
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error(`[delhivery-create-shipment] Serviceability API error ${res.status}: ${errText.slice(0, 500)}`);
      return null;
    }
    const data = await res.json();
    console.log(`[delhivery-create-shipment] Serviceability raw response for ${pincode}: ${JSON.stringify(data).slice(0, 500)}`);
    const parsed = parseServiceability(data);
    if (!parsed) {
      console.error(`[delhivery-create-shipment] Unexpected serviceability response format for pincode ${pincode}`);
      return null;
    }
    console.log(`[delhivery-create-shipment] Serviceability for ${pincode} → serviceable: ${parsed.serviceable}, cod: ${parsed.cod}, prepaid: ${parsed.prepaid}`);
    return parsed;
  } catch (err) {
    console.error(`[delhivery-create-shipment] Pincode serviceability check error: ${(err as Error).message}`);
    return null;
  }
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

    // Load Delhivery config from server-only config table
    const { data: tokenRow } = await supabaseAdmin
      .from('payment_config')
      .select('value')
      .eq('key', 'delhivery_api_token')
      .maybeSingle();

    const { data: pickupRow } = await supabaseAdmin
      .from('payment_config')
      .select('value')
      .eq('key', 'delhivery_pickup_location')
      .maybeSingle();

    if (!tokenRow?.value) {
      console.error('[delhivery-create-shipment] API token not configured');
      return new Response(
        JSON.stringify({ error: 'Delhivery API token not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!pickupRow?.value) {
      console.error('[delhivery-create-shipment] Pickup location not configured');
      return new Response(
        JSON.stringify({ error: 'Delhivery pickup location not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const API_TOKEN = tokenRow.value;
    const PICKUP_LOCATION = pickupRow.value;

    // Auth check — accept either a user JWT or the service role key.
    // The service role key is used when another edge function (e.g.
    // razorpay-verify-payment) calls this function server-to-server.
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const isServiceRole = token === serviceRoleKey;
    if (!isServiceRole) {
      const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
      if (authError || !user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const body = await req.json();
    const { order_id, package_details } = body;
    if (!order_id) {
      return new Response(
        JSON.stringify({ error: 'order_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Optional admin-provided override for package name, quantity, weight, and dimensions.
    // When provided, these values are used instead of the auto-aggregated defaults.
    const hasPackageOverride = package_details && typeof package_details === 'object';
    const overrideName = hasPackageOverride ? String(package_details.product_name || '').trim() : null;
    const overrideQuantity = hasPackageOverride && package_details.quantity ? Math.max(1, Math.round(Number(package_details.quantity)) || 0) : null;
    const overrideWeight = hasPackageOverride && package_details.weight ? Math.max(50, Math.round(Number(package_details.weight)) || 0) : null;
    const overrideLength = hasPackageOverride && package_details.length ? Math.max(1, Math.round(Number(package_details.length)) || 0) : null;
    const overrideWidth = hasPackageOverride && package_details.width ? Math.max(1, Math.round(Number(package_details.width)) || 0) : null;
    const overrideHeight = hasPackageOverride && package_details.height ? Math.max(1, Math.round(Number(package_details.height)) || 0) : null;

    if (hasPackageOverride) {
      console.log(`[delhivery-create-shipment] Package override received for order ${order_id}: name="${overrideName}", qty=${overrideQuantity}, weight=${overrideWeight}g, L=${overrideLength} W=${overrideWidth} H=${overrideHeight}cm`);
    }

    // --- Idempotency: check if shipment already created ---
    const { data: existingOrder } = await supabaseAdmin
      .from('orders')
      .select('id, status, delhivery_waybill, delhivery_shipment_id, delhivery_status, payment_method, total_amount, delivery_name, delivery_phone, delivery_address_line1, delivery_address_line2, delivery_city, delivery_state, delivery_pincode, razorpay_payment_id')
      .eq('id', order_id)
      .maybeSingle();

    if (!existingOrder) {
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (existingOrder.delhivery_waybill) {
      console.log(`[delhivery-create-shipment] Shipment already exists for order ${order_id}, AWB: ${existingOrder.delhivery_waybill}`);
      return new Response(
        JSON.stringify({
          success: true,
          waybill: existingOrder.delhivery_waybill,
          shipment_id: existingOrder.delhivery_shipment_id,
          status: existingOrder.delhivery_status,
          message: 'Shipment already created',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Only create shipment for paid/confirmed orders
    if (!['Paid', 'Confirmed'].includes(existingOrder.status)) {
      console.error(`[delhivery-create-shipment] Order ${order_id} status is '${existingOrder.status}', cannot create shipment`);
      return new Response(
        JSON.stringify({ error: `Order must be Paid or Confirmed to create shipment (current: ${existingOrder.status})` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Server-side validation of all required customer fields ---
    const missing: string[] = [];
    if (!existingOrder.delivery_name) missing.push('delivery_name');
    if (!existingOrder.delivery_phone) missing.push('delivery_phone');
    if (!existingOrder.delivery_address_line1) missing.push('delivery_address_line1');
    if (!existingOrder.delivery_city) missing.push('delivery_city');
    if (!existingOrder.delivery_state) missing.push('delivery_state');
    if (!existingOrder.delivery_pincode) missing.push('delivery_pincode');

    if (missing.length > 0) {
      console.error(`[delhivery-create-shipment] Missing required address fields for order ${order_id}: ${missing.join(', ')}`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: `Missing required fields: ${missing.join(', ')}`, updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: `Missing required shipping fields: ${missing.join(', ')}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Normalize and validate the consignee pincode ---
    const consigneePincode = normalizePincode(existingOrder.delivery_pincode);
    if (!consigneePincode) {
      console.error(`[delhivery-create-shipment] Invalid consignee pincode for order ${order_id}: raw="${existingOrder.delivery_pincode}"`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: `Invalid consignee pincode: "${existingOrder.delivery_pincode}"`, updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: `Invalid consignee pincode. Expected 6 digits, got: "${existingOrder.delivery_pincode}"` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Pre-check: verify destination pincode is serviceable before creating shipment ---
    const serviceability = await checkPincodeServiceability(consigneePincode, API_TOKEN);
    if (serviceability === null) {
      // API call itself failed — this is NOT the same as "not serviceable"
      console.error(`[delhivery-create-shipment] Serviceability check failed (API error) for pincode ${consigneePincode}, order ${order_id}`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: 'Unable to verify pincode serviceability right now. Please try again.', updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: 'Unable to verify pincode serviceability right now. Please try again.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!serviceability.serviceable) {
      console.error(`[delhivery-create-shipment] Pincode ${consigneePincode} is NOT serviceable for order ${order_id}`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: `Pincode ${consigneePincode} is not serviceable by Delhivery`, updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: `Pincode ${consigneePincode} is not serviceable by Delhivery` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    // --- Determine actual payment mode from order data ---
    // If the order has a razorpay_payment_id, it was paid online → always Pre-paid.
    // This is the source of truth, not the payment_method column, which could be stale.
    const isPrepaid = existingOrder.payment_method === 'Razorpay' || !!existingOrder.razorpay_payment_id;
    console.log(`[delhivery-create-shipment] Order ${order_id} | payment_method="${existingOrder.payment_method}" | razorpay_payment_id=${existingOrder.razorpay_payment_id ? 'present' : 'absent'} → determined as ${isPrepaid ? 'Pre-paid' : 'COD'}`);

    // For COD orders, also verify COD is available at destination
    if (serviceability && serviceability.serviceable && !isPrepaid && !serviceability.cod) {
      console.error(`[delhivery-create-shipment] COD not available for pincode ${consigneePincode} (order ${order_id})`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: `COD not available for pincode ${consigneePincode}. Please use online payment.`, updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: `COD is currently unavailable for this pincode. Please choose online payment. (Pincode: ${consigneePincode})` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch order items — join to toys to pick up per-product package weight
    // and shipping dimensions (weight in kg, dims in cm).
    const { data: orderItems, error: itemsErr } = await supabaseAdmin
      .from('order_items')
      .select('toy_name, quantity, unit_price, total_price, product_code, toy:toys(package_weight, package_length, package_width, package_height)')
      .eq('order_id', order_id);

    if (itemsErr || !orderItems || orderItems.length === 0) {
      console.error(`[delhivery-create-shipment] Failed to fetch order items for ${order_id}: ${itemsErr?.message}`);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch order items' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const cleanField = (raw: unknown, maxLength = 80): string =>
      String(raw || 'Unknown Product')
        .replace(/[,&#%;]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLength);

    const DEFAULT_HSN = '95030030';
    const orderTotal = Math.round(existingOrder.total_amount);
    const quantities = orderItems.map((item) => Math.max(1, Number(item.quantity) || 1));
    const totalQuantity = quantities.reduce((sum, quantity) => sum + quantity, 0);

    const productNameField = overrideName
      ? cleanField(overrideName, 500)
      : orderItems
          .map((item) => cleanField(item.toy_name))
          .join(', ')
          .slice(0, 500);
    const productCodeField = orderItems
      .map((item) => cleanField(item.product_code || 'N/A', 50))
      .join(', ')
      .slice(0, 500);
    const quantityField = overrideQuantity !== null ? String(overrideQuantity) : quantities.join(', ');
    const unitPriceField = orderItems
      .map((item) => Math.round(Number(item.unit_price) || 0))
      .join(', ');
    const productsList = overrideName
      ? cleanField(overrideName, 500)
      : orderItems
          .map((item, index) => `${quantities[index]}x ${cleanField(item.toy_name)}`)
          .join(' | ')
          .slice(0, 500);
    const commentField = orderItems
      .map((item, index) => `${quantities[index]}x ${cleanField(item.toy_name)} @Rs${Math.round(Number(item.unit_price) || 0)}`)
      .join(' | ')
      .slice(0, 500);
    const totalQuantityFinal = overrideQuantity !== null ? overrideQuantity : totalQuantity;

    console.log(`[delhivery-create-shipment] Product fields for order ${order_id} (${orderItems.length} line items):`);
    console.log(`  product_name: "${productNameField}"`);
    console.log(`  quantity: "${quantityField}"`);
    console.log(`  unit_price: "${unitPriceField}"`);
    console.log(`  cod_amount: ${orderTotal}`);
    console.log(`  order_quantity: ${totalQuantity}`);
    console.log(`  products: "${productsList}"`);
    console.log(`  comment: "${commentField}"`);

    // --- Aggregate package weight and dimensions from the actual products ---
    // Delhivery expects: weight in GRAMS (not kg), shipment_width/height/length in cm.
    // The package_weight column in the toys table is stored in kg, so we
    // convert to grams by multiplying by 1000 before sending to Delhivery.
    // Each order item has quantity — weight is multiplied by quantity (total
    // physical weight of all units), while box dimensions are the single
    // largest product's dimensions (one box per shipment).
    // Falls back to safe defaults (500g / 10 cm cube) when a product has no
    // value stored, so Delhivery never receives a zero or missing dimension.
    const DEFAULT_WEIGHT_GRAMS = 500;
    const DEFAULT_DIM = 10;
    const BOX_PADDING_CM = 2; // padding added to each dimension for packing material

    let totalWeightKg = 0;
    let hasWeight = false;
    let maxLen = 0, maxWid = 0, totalHgt = 0;
    let hasDim = false;

    for (const oi of orderItems) {
      const toy = Array.isArray(oi.toy) ? oi.toy[0] : oi.toy;
      const qty = oi.quantity || 1;
      const w = Number(toy?.package_weight);
      if (typeof w === 'number' && w > 0) {
        totalWeightKg += w * qty;
        hasWeight = true;
      }
      const l = Number(toy?.package_length);
      const wd = Number(toy?.package_width);
      const h = Number(toy?.package_height);
      if (typeof l === 'number' && l > 0) { maxLen = Math.max(maxLen, l); hasDim = true; }
      if (typeof wd === 'number' && wd > 0) { maxWid = Math.max(maxWid, wd); hasDim = true; }
      // Height is SUMMED across items (items stacked), multiplied by qty
      if (typeof h === 'number' && h > 0) { totalHgt += h * qty; hasDim = true; }
    }

    // Convert kg → grams for Delhivery, minimum 50g to avoid rejection
    const shipmentWeightGrams = overrideWeight !== null
      ? overrideWeight
      : hasWeight
        ? Math.max(50, Math.round(totalWeightKg * 1000))
        : DEFAULT_WEIGHT_GRAMS;
    // Length & width = max single-item dimension + padding
    // Height = sum of all item heights + padding (items stacked)
    const shipmentLength = overrideLength !== null
      ? overrideLength
      : hasDim && maxLen > 0 ? Math.round(maxLen + BOX_PADDING_CM) : DEFAULT_DIM;
    const shipmentWidth  = overrideWidth !== null
      ? overrideWidth
      : hasDim && maxWid > 0 ? Math.round(maxWid + BOX_PADDING_CM) : DEFAULT_DIM;
    const shipmentHeight = overrideHeight !== null
      ? overrideHeight
      : hasDim && totalHgt > 0 ? Math.round(totalHgt + BOX_PADDING_CM) : DEFAULT_DIM;

    console.log(`[delhivery-create-shipment] Package calc for order ${order_id}: weight=${shipmentWeightGrams}g (from ${totalWeightKg}kg), L=${shipmentLength}cm W=${shipmentWidth}cm H=${shipmentHeight}cm (from ${orderItems.length} line items, had_weight=${hasWeight}, had_dims=${hasDim})`);

    // Payment mode sent to Delhivery — must exactly match the actual payment method.
    // Pre-paid for Razorpay orders (verified by payment_id presence), COD for all others.
    const paymentMode = isPrepaid ? 'Pre-paid' : 'COD';
    const codAmount = isPrepaid ? 0 : Math.round(existingOrder.total_amount);

    // Strip Delhivery-rejected special characters (& # % ;) that would cause
    // the entire shipment creation to fail.
    const cleanAddrPart = (s: unknown) =>
      String(s || '').replace(/[&#%]/g, ' ').replace(/\s+/g, ' ').trim();
    const deliveryName = cleanAddrPart(existingOrder.delivery_name);
    const fullAddress = [
      cleanAddrPart(existingOrder.delivery_address_line1),
      cleanAddrPart(existingOrder.delivery_address_line2),
    ].filter(Boolean).join(', ');

    if (!fullAddress) {
      console.error(`[delhivery-create-shipment] Computed address is empty for order ${order_id}`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: 'Computed delivery address is empty', updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: 'Delivery address is empty' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delhivery Package Order Creation API
    // POST /api/cmu/create.json
    // Body: format=json&data=<JSON string>
    //
    // CRITICAL: Delhivery uses abbreviated field names:
    //   add     = shipping address (NOT "address")
    //   name    = customer name
    //   phone   = customer phone
    //   city    = city
    //   state   = state
    //   pin     = consignee (customer) pincode — MUST be "pin", NOT "pincode" — 6-digit string
    //   order   = order reference
    //   products = product description
    //   payment_mode = "Pre-paid" or "COD"
    //   cod_amount = COD amount (0 for prepaid)
    //   weight  = weight in GRAMS (not kg)
    //   shipment_width/height/length = dimensions in cm
    //   pickup_location = registered pickup location name
    //
    // Per Delhivery API docs: "Mandatory Fields: Pin, phone and address"
    const shipmentData = {
      shipments: [
        {
          waybill: '',
          order: order_id.slice(0, 8).toUpperCase(),
          order_date: new Date().toISOString().split('T')[0],
          pickup_location: PICKUP_LOCATION,
          comment: commentField,
          shipment_width: shipmentWidth,
          shipment_height: shipmentHeight,
          shipment_length: shipmentLength,
          weight: shipmentWeightGrams,
          products: productsList,
          product_name: productNameField,
          product_code: productCodeField,
          quantity: quantityField,
          unit_price: unitPriceField,
          hsn_code: DEFAULT_HSN,
          order_quantity: totalQuantityFinal,
          phone: String(existingOrder.delivery_phone).trim(),
          name: deliveryName,
          add: fullAddress,
          city: String(existingOrder.delivery_city).trim(),
          state: String(existingOrder.delivery_state).trim(),
          pin: consigneePincode,
          payment_mode: paymentMode,
          cod_amount: codAmount,
          total_amount: Math.round(existingOrder.total_amount),
          return_pincode: '',
          return_city: '',
          return_phone: '',
          return_address: '',
          return_state: '',
          return_country: '',
          seller_name: 'Kreedanika',
          seller_address: 'Kreedanika Warehouse',
          seller_pincode: '',
          seller_city: '',
          seller_state: '',
          seller_country: '',
          extra: {
            return_reason: '',
          },
        },
      ],
      pickup_location: {
        name: PICKUP_LOCATION,
      },
    };

    const formData = new URLSearchParams();
    formData.append('format', 'json');
    formData.append('data', JSON.stringify(shipmentData));

    // Safe debug log — logs shipment details WITHOUT the API token
    console.log(`[delhivery-create-shipment] Order ${order_id} | pickup: ${PICKUP_LOCATION} | payment: ${paymentMode} | qty: ${totalQuantity} | consignee_pin(raw="${existingOrder.delivery_pincode}" sanitized="${consigneePincode}" type=${typeof consigneePincode}) | city: ${existingOrder.delivery_city} | phone: ${existingOrder.delivery_phone}`);
    console.log(`[delhivery-create-shipment] Shipment payload (no secrets): ${JSON.stringify({ ...shipmentData.shipments[0], products: `[${orderItems.length} items]` })}`);
    console.log(`[delhivery-create-shipment] Shipment payload keys: ${Object.keys(shipmentData.shipments[0]).join(', ')}`);

    const delhiveryRes = await fetch(`${DELHIVERY_BASE}/api/cmu/create.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${API_TOKEN}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: formData.toString(),
    });

    const responseText = await delhiveryRes.text();

    if (!delhiveryRes.ok) {
      console.error(`[delhivery-create-shipment] Delhivery API error ${delhiveryRes.status}: ${responseText}`);
      await supabaseAdmin
        .from('orders')
        .update({
          delhivery_error: `Delhivery API error ${delhiveryRes.status}: ${responseText.slice(0, 500)}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order_id);

      return new Response(
        JSON.stringify({ error: 'Failed to create Delhivery shipment', details: responseText.slice(0, 500) }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let delhiveryData;
    try {
      delhiveryData = JSON.parse(responseText);
    } catch {
      console.error(`[delhivery-create-shipment] Failed to parse Delhivery response: ${responseText}`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: 'Invalid JSON response from Delhivery', updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: 'Invalid response from Delhivery' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse Delhivery response - it returns packages array with waybill
    const packages = delhiveryData?.packages || [];
    if (packages.length === 0 || !packages[0]?.waybill) {
      const errMsg = packages[0]?.remarks || packages[0]?.error || JSON.stringify(delhiveryData).slice(0, 500);
      console.error(`[delhivery-create-shipment] No waybill in response: ${errMsg}`);
      console.error(`[delhivery-create-shipment] Full Delhivery response: ${responseText.slice(0, 1000)}`);
      await supabaseAdmin
        .from('orders')
        .update({ delhivery_error: `No waybill generated: ${errMsg}`, updated_at: new Date().toISOString() })
        .eq('id', order_id);
      return new Response(
        JSON.stringify({ error: 'No waybill generated by Delhivery', details: errMsg }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const waybill = packages[0].waybill;
    const shipmentId = packages[0].client_order_id || packages[0].shipment_id || null;
    const shipmentStatus = packages[0].status || packages[0].shipment_status || 'Created';

    // Store AWB and shipment details - do NOT change order status to Shipped yet
    const { error: updateErr } = await supabaseAdmin
      .from('orders')
      .update({
        delhivery_waybill: waybill,
        delhivery_shipment_id: shipmentId,
        delhivery_status: shipmentStatus,
        delhivery_created_at: new Date().toISOString(),
        delhivery_error: null,
        status: 'Confirmed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order_id);

    if (updateErr) {
      console.error(`[delhivery-create-shipment] Failed to update order ${order_id}: ${updateErr.message}`);
      return new Response(
        JSON.stringify({ error: 'Shipment created but failed to update order', waybill }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[delhivery-create-shipment] Shipment created for order ${order_id}, AWB: ${waybill}`);

    return new Response(
      JSON.stringify({
        success: true,
        waybill,
        shipment_id: shipmentId,
        status: shipmentStatus,
        message: 'Shipment created successfully',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error(`[delhivery-create-shipment] Unexpected error: ${(error as Error).message}`);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
