import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.14";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Rate limit: 5 campaigns/hour per IP, 10/hour per admin user
const IP_LIMIT = 5;
const USER_LIMIT = 10;
const WINDOW = 3600;

function getClientIP(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

function rateLimitResponse(retryAfter: number) {
  return new Response(
    JSON.stringify({
      error: "Rate limit exceeded. Try again later.",
      retry_after_seconds: retryAfter,
    }),
    {
      status: 429,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Retry-After": String(retryAfter),
      },
    }
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const GMAIL_USER = Deno.env.get("GMAIL_USER");
    const GMAIL_APP_PASSWORD = Deno.env.get("GMAIL_APP_PASSWORD");

    if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
      return new Response(
        JSON.stringify({ error: "Gmail credentials not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD secrets." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // --- Auth check: only admins may send campaigns ---
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: adminRow } = await supabase
      .from("admin_users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (!adminRow) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- Rate limiting: IP-based + user-based ---
    const clientIP = getClientIP(req);
    const { data: ipLimit } = await supabase.rpc("check_rate_limit", {
      p_identifier: clientIP,
      p_identifier_type: "ip",
      p_endpoint: "send-email",
      p_max_requests: IP_LIMIT,
      p_window_seconds: WINDOW,
    });
    if (ipLimit && ipLimit.allowed === false) {
      return rateLimitResponse(ipLimit.retry_after_seconds);
    }
    const { data: userLimit } = await supabase.rpc("check_rate_limit", {
      p_identifier: user.id,
      p_identifier_type: "user",
      p_endpoint: "send-email",
      p_max_requests: USER_LIMIT,
      p_window_seconds: WINDOW,
    });
    if (userLimit && userLimit.allowed === false) {
      return rateLimitResponse(userLimit.retry_after_seconds);
    }

    const { subject, body_html, campaign_id } = await req.json();

    if (!subject || !body_html) {
      return new Response(
        JSON.stringify({ error: "Missing subject or body_html" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: customers } = await supabase
      .from("customers")
      .select("email")
      .eq("marketing_opt_in", true)
      .not("email", "is", null);

    if (!customers || customers.length === 0) {
      return new Response(
        JSON.stringify({ message: "No subscribers found", sent: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const emails = customers.map((c) => c.email).filter(Boolean);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD,
      },
    });

    const fromName = "Aira Global Hub";
    let sentCount = 0;
    let lastError: string | null = null;

    for (const to of emails) {
      try {
        await transporter.sendMail({
          from: `${fromName} <${GMAIL_USER}>`,
          to,
          subject,
          html: body_html,
        });
        sentCount++;
      } catch (err) {
        lastError = err.message;
      }
    }

    if (campaign_id) {
      await supabase
        .from("email_campaigns")
        .update({
          status: sentCount > 0 ? "sent" : "failed",
          recipient_count: sentCount,
          sent_at: new Date().toISOString(),
        })
        .eq("id", campaign_id);
    }

    if (sentCount === 0) {
      return new Response(
        JSON.stringify({ error: lastError || "Failed to send emails" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, total: emails.length }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
