import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({ error: "Supabase admin access is not configured." }, { status: 500 });
  }

  let event: Stripe.Event;

  try {
    const body = await request.text();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe webhook signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = session.metadata?.bookingId;
    const paymentId = session.metadata?.paymentId;

    if (bookingId) {
      await supabase
        .from("bookings")
        .update({
          status: "confirmed",
        })
        .eq("id", bookingId);
    }

    if (paymentId) {
      await supabase
        .from("payments")
        .update({
          status: session.payment_status === "paid" ? "paid" : session.payment_status,
          stripe_session_id: session.id,
        })
        .eq("id", paymentId);
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;

    await supabase
      .from("payments")
      .update({
        status: "expired",
      })
      .eq("stripe_session_id", session.id);

    const bookingId = session.metadata?.bookingId;

    if (bookingId) {
      await supabase
        .from("bookings")
        .update({
          status: "cancelled",
        })
        .eq("id", bookingId);
    }
  }

  return NextResponse.json({ received: true });
}
