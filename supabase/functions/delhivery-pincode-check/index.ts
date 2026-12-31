import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const DELHIVERY_BASE = 'https://track.delhivery.com';

/**
 * Parse the Delhivery pincode serviceability response.
 *
 * Actual Delhivery response format:
 *   { "delivery_codes": [ { "postal_code": { "pin": 110017, "pre_paid": "Y", "cash": "Y", "pickup": "Y" } } ] }
 *
 * Key field names:
 *   pre_paid = "Y"/"N" for prepaid availability
 *   cash    = "Y"/"N" for COD availability  (NOT "cod")
 *   pickup  = "Y"/"N" for reverse pickup
 *
 * Returns null when the API call itself fails (so callers can
 * distinguish "API error" from "pincode not serviceable").
 */
function parseServiceability(data: unknown): { serviceable: boolean; cod: boolean; prepaid: boolean } | null {
  try {
    const deliveryCodes = (data as any)?.delivery_codes;
    if (!Array.isArray(deliveryCodes)) {
      // Some account configs return an object keyed by pincode; handle both.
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
      return null; // unexpected response shape — treat as API error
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

    // Load Delhivery API token from server-only config table
    const { data: tokenRow, error: tokenErr } = await supabaseAdmin
      .from('payment_config')
      .select('value')
      .eq('key', 'delhivery_api_token')
      .maybeSingle();

    if (tokenErr || !tokenRow?.value) {
      console.error('[delhivery-pincode-check] API token not configured');
      return new Response(
        JSON.stringify({ error: 'Delhivery API token not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const API_TOKEN = tokenRow.value;

    // Auth check - require valid user JWT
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

    const { pincode: rawPincode } = await req.json();
    const pincode = rawPincode ? String(rawPincode).trim().replace(/\D/g, '') : '';
    if (!/^\d{6}$/.test(pincode)) {
      return new Response(
        JSON.stringify({ error: 'A valid 6-digit pincode is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delhivery Pincode Serviceability API
    // GET /c/api/pin-codes/json/?filter_codes=<pincode>
    const apiUrl = `${DELHIVERY_BASE}/c/api/pin-codes/json/?filter_codes=${pincode}`;
    console.log(`[delhivery-pincode-check] Checking pincode: ${pincode} | endpoint: ${apiUrl}`);

    const delhiveryRes = await fetch(apiUrl, {
      headers: {
        'Authorization': `Token ${API_TOKEN}`,
        'Accept': 'application/json',
      },
    });

    if (!delhiveryRes.ok) {
      const errText = await delhiveryRes.text();
      console.error(`[delhivery-pincode-check] Delhivery API error ${delhiveryRes.status}: ${errText.slice(0, 500)}`);
      // API failure is NOT the same as "COD unavailable" — return a clear error
      return new Response(
        JSON.stringify({
          error: 'Unable to verify COD availability right now. Please try again.',
          serviceable: false,
          cod: false,
          prepaid: false,
          pincode,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await delhiveryRes.json();
    console.log(`[delhivery-pincode-check] Pincode ${pincode} raw response: ${JSON.stringify(data).slice(0, 500)}`);

    const parsed = parseServiceability(data);
    if (!parsed) {
      console.error(`[delhivery-pincode-check] Unexpected response format for pincode ${pincode}: ${JSON.stringify(data).slice(0, 500)}`);
      return new Response(
        JSON.stringify({
          error: 'Unable to verify COD availability right now. Please try again.',
          serviceable: false,
          cod: false,
          prepaid: false,
          pincode,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[delhivery-pincode-check] Pincode ${pincode} → serviceable: ${parsed.serviceable}, cod: ${parsed.cod}, prepaid: ${parsed.prepaid}`);

    return new Response(
      JSON.stringify({
        serviceable: parsed.serviceable,
        cod: parsed.cod,
        prepaid: parsed.prepaid,
        pincode,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error(`[delhivery-pincode-check] Unexpected error: ${(error as Error).message}`);
    return new Response(
      JSON.stringify({
        error: 'Unable to verify COD availability right now. Please try again.',
        serviceable: false,
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
