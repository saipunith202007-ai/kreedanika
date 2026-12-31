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

async function hmacSha256Hex(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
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

    // --- Load Razorpay secret from server-only config table ---
    const { data: secretRow, error: secretErr } = await supabaseAdmin
      .from('payment_config')
      .select('value')
      .eq('key', 'razorpay_key_secret')
      .maybeSingle();

    if (secretErr || !secretRow?.value) {
      return new Response(
        JSON.stringify({ error: 'Razorpay credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const RAZORPAY_KEY_SECRET = secretRow.value;

    // --- Auth check ---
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

    // --- Rate limiting: 20 verifications per hour per user ---
    const { data: userLimit } = await supabaseAdmin.rpc('check_rate_limit', {
      p_identifier: user.id,
      p_identifier_type: 'user',
      p_endpoint: 'razorpay-verify-payment',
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
      p_endpoint: 'razorpay-verify-payment',
      p_max_requests: 30,
      p_window_seconds: 3600,
    });
    if (ipLimit && ipLimit.allowed === false) {
      return rateLimitResponse(ipLimit.retry_after_seconds);
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_db_id } = await req.json();

    // --- Validate required fields ---
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return new Response(
        JSON.stringify({ error: 'Missing required payment fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Verify signature: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET) ---
    const expectedSignature = await hmacSha256Hex(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      RAZORPAY_KEY_SECRET
    );

    if (expectedSignature !== razorpay_signature) {
      // Signature mismatch — do NOT mark as paid
      return new Response(
        JSON.stringify({ error: 'Payment signature verification failed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // --- Signature matches: mark order as paid ---
    if (order_db_id) {
      await supabaseAdmin
        .from('orders')
        .update({
          status: 'Paid',
          razorpay_payment_id: razorpay_payment_id,
          razorpay_signature: razorpay_signature,
        })
        .eq('id', order_db_id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment verified successfully',
        payment_id: razorpay_payment_id,
        order_id: razorpay_order_id,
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
