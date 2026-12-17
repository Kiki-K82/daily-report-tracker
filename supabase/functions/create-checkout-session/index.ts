// Opens a Stripe Checkout page for the signed-in user ($25/month subscription).
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = ["https://app.k2ktechllc.com", "http://localhost:5173"];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // 1. Who is calling? (read from their own sign-in)
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKeys["default"]);
    const { data: { user }, error } = await admin.auth.getUser(token);
    if (error || !user) return json({ error: "Not signed in" }, 401);

    // 2. Where to send them back afterwards (live app, or localhost while testing)
    const origin = req.headers.get("Origin") ?? "";
    const appUrl = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

    // 3. Ask Stripe for a checkout page
    const params = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": Deno.env.get("STRIPE_PRICE_ID")!,
      "line_items[0][quantity]": "1",
      client_reference_id: user.id,
      customer_email: user.email ?? "",
      "subscription_data[metadata][user_id]": user.id,
      success_url: `${appUrl}/?checkout=success`,
      cancel_url: `${appUrl}/?checkout=cancel`,
    });

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("STRIPE_SECRET_KEY")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });
    const session = await res.json();
    if (!res.ok) return json({ error: session.error?.message ?? "Stripe error" }, 500);

    return json({ url: session.url });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});