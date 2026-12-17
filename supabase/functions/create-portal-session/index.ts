// Opens Stripe's "manage subscription" page (cancel, update card) for the signed-in user.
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
    // 1. Who is calling?
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKeys["default"]);
    const { data: { user }, error } = await admin.auth.getUser(token);
    if (error || !user) return json({ error: "Not signed in" }, 401);

    // 2. Find their Stripe customer
    const { data: plan } = await admin
      .from("user_plans").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (!plan?.stripe_customer_id) return json({ error: "No subscription found" }, 404);

    // 3. Ask Stripe for the portal page, then come back to the app
    const origin = req.headers.get("Origin") ?? "";
    const appUrl = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];
    const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("STRIPE_SECRET_KEY")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ customer: plan.stripe_customer_id, return_url: appUrl }),
    });
    const session = await res.json();
    if (!res.ok) return json({ error: session.error?.message ?? "Stripe error" }, 500);

    return json({ url: session.url });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});