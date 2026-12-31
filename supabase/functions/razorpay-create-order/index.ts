import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function getClientIP(req: Request): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const real = req.headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}

function rateLimitResponse(retryAfter: number) {
  return new Response(
    JSON.stringify({ error: 'Rate limit exceeded. Try again later.', retry_after_seconds: retryAfter }),
    {
      status: 429,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': String(retryAfter) },
    }
  );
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

    // --- Load Razorpay credentials from server-only config table ---
    const { data: creds, error: credsErr } = await supabaseAdmin
      .from('payment_config')
      .select('key, value')
      .in('key', ['razorpay_key_id', 'razorpay_key_secret']);

    if (credsErr || !creds || creds.length < 2) {
      return new Response(
        JSON.stringify({ error: 'Razorpay credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const credMap = new Map(creds.map((c: { key: string; value: string }) => [c.key, c.value]));
    const RAZORPAY_KEY_ID = credMap.get('razorpay_key_id') ?? '';
    const RAZORPAY_KEY_SECRET = credMap.get('razorpay_key_secret') ?? '';

    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
      return new Response(
        JSON.stringify({ error: 'Razorpay credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Auth check: must be signed in ---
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

    // --- Rate limiting: 20 order creations per hour per user ---
    const { data: userLimit } = await supabaseAdmin.rpc('check_rate_limit', {
      p_identifier: user.id,
      p_identifier_type: 'user',
      p_endpoint: 'razorpay-create-order',
      p_max_requests: 20,
      p_window_seconds: 3600,
    });
    if (userLimit && userLimit.allowed === false) {
      return rateLimitResponse(userLimit.retry_after_seconds);
    }
    const clientIP = getClientIP(req);
    const { data: ipLimit } = await supabaseAdmin.rpc('check_rate_limit', {
      p_identifier: clientIP,
      p_identifier_type: 'ip',
      p_endpoint: 'razorpay-create-order',
      p_max_requests: 30,
      p_window_seconds: 3600,
    });
    if (ipLimit && ipLimit.allowed === false) {
      return rateLimitResponse(ipLimit.retry_after_seconds);
    }

    const { amount, currency, receipt, order_db_id } = await req.json();

    // --- Validate amount (minimum 100 paise = ₹1) ---
    if (!amount || typeof amount !== 'number' || amount < 100) {
      return new Response(
        JSON.stringify({ error: 'Amount must be at least 100 paise (₹1)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!currency) {
      return new Response(
        JSON.stringify({ error: 'currency is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Call Razorpay API to create order ---
    const basicAuth = btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(amount),
        currency,
        receipt: receipt || undefined,
        payment_capture: 1,
      }),
    });

    const rzpData = await rzpRes.json();

    if (!rzpRes.ok) {
      return new Response(
        JSON.stringify({ error: rzpData?.error?.description || 'Razorpay order creation failed' }),
        { status: rzpRes.status === 401 ? 401 : 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Link Razorpay order to DB order if provided ---
    if (order_db_id) {
      await supabaseAdmin
        .from('orders')
        .update({
          razorpay_order_id: rzpData.id,
          payment_method: 'Razorpay',
          status: 'Awaiting Payment',
        })
        .eq('id', order_db_id);
    }

    return new Response(
      JSON.stringify({
        order_id: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        key_id: RAZORPAY_KEY_ID,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
