// Receives Stripe's messages and turns a user's paid plan on or off.
import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  // 1. Make sure the message really came from Stripe
  const signature = req.headers.get("Stripe-Signature") ?? "";
  const body = await req.text();
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body, signature, Deno.env.get("STRIPE_WEBHOOK_SECRET")!, undefined, cryptoProvider,
    );
  } catch (err) {
    return new Response(`Invalid signature: ${err.message}`, { status: 400 });
  }

  const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKeys["default"]);

  try {
    // 2. Payment finished: turn the paid plan on
    if (event.type === "checkout.session.completed") {
      const s = event.data.object;
      const userId = s.client_reference_id;
      if (userId && s.mode === "subscription") {
        const { data: existing } = await admin
          .from("user_plans").select("plan").eq("user_id", userId).maybeSingle();
        const { error } = await admin.from("user_plans").upsert({
          user_id: userId,
          plan: existing?.plan === "tester" ? "tester" : "active", // never downgrade a tester
          stripe_customer_id: s.customer,
          stripe_subscription_id: s.subscription,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
      }
    }

    // 3. Subscription ended (canceled or unpaid): turn the paid plan off
    if (
      event.type === "customer.subscription.deleted" ||
      (event.type === "customer.subscription.updated" &&
        ["canceled", "unpaid", "incomplete_expired"].includes(event.data.object.status))
    ) {
      const { error } = await admin.from("user_plans").delete()
        .eq("stripe_subscription_id", event.data.object.id)
        .eq("plan", "active"); // testers are never removed
      if (error) throw error;
    }
  } catch (err) {
    // A failure here makes Stripe try again later
    return new Response(`Error: ${err.message}`, { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { "Content-Type": "application/json" },
  });
});