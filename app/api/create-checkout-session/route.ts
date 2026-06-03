import { NextResponse } from "next/server";
import { getBookingSlot, getBookingTotal, PLATFORM_FEE_AUD } from "@/lib/booking";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { stripe } from "@/lib/stripe";

const placeholderStripeKeys = new Set(["", "sk_test_placeholder", "sk_test_your_key"]);

export async function POST(request: Request) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.URL || new URL(request.url).origin;
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY || "";

  try {
    const authResult = await requireAuthenticatedUser(request);

    if (!authResult.user) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status });
    }

    const supabase = getSupabaseAdminClient();

    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase admin access is not configured. Add SUPABASE_SERVICE_ROLE_KEY to continue." },
        { status: 500 },
      );
    }

    const payload = (await request.json()) as {
      providerId?: string;
      slot?: string;
    };

    if (!payload.providerId) {
      return NextResponse.json({ error: "A provider is required before checkout can begin." }, { status: 400 });
    }

    const slot = getBookingSlot(payload.slot);

    const [{ data: provider, error: providerError }, { data: service, error: serviceError }] = await Promise.all([
      supabase
        .from("provider_profiles")
        .select("id, business_name")
        .eq("id", payload.providerId)
        .maybeSingle(),
      supabase
        .from("services")
        .select("id, name, price")
        .eq("provider_id", payload.providerId)
        .order("created_at")
        .limit(1)
        .maybeSingle(),
    ]);

    if (providerError || !provider) {
      return NextResponse.json(
        { error: "This provider is not available in Supabase yet. Create a real provider profile before testing live checkout." },
        { status: 400 },
      );
    }

    if (serviceError || !service) {
      return NextResponse.json(
        { error: "This provider does not have a saved service yet. Add a service record in Supabase before checkout." },
        { status: 400 },
      );
    }

    const sessionPrice = Number(service.price);

    if (!Number.isFinite(sessionPrice)) {
      return NextResponse.json({ error: "The provider service price is invalid." }, { status: 400 });
    }

    const totalAmount = getBookingTotal(sessionPrice);

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        customer_id: authResult.user.id,
        provider_id: provider.id,
        service_id: service.id,
        booking_date: slot.startsAt,
        status: "pending",
        total_amount: totalAmount,
      })
      .select("id")
      .single();

    if (bookingError || !booking) {
      return NextResponse.json({ error: "The booking could not be created." }, { status: 500 });
    }

    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .insert({
        booking_id: booking.id,
        amount: totalAmount,
        status: "pending",
      })
      .select("id")
      .single();

    if (paymentError || !payment) {
      return NextResponse.json({ error: "The payment record could not be created." }, { status: 500 });
    }

    if (placeholderStripeKeys.has(stripeSecretKey)) {
      const demoUrl = new URL("/bookings", appUrl);
      demoUrl.searchParams.set("demo", "true");
      demoUrl.searchParams.set("bookingId", booking.id);
      demoUrl.searchParams.set("providerId", provider.id);
      demoUrl.searchParams.set("slot", slot.startsAt);

      return NextResponse.json({ url: demoUrl.toString() });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "aud",
            product_data: {
              name: `${provider.business_name} ${service.name}`,
              description: `Booked for ${slot.startsAt}`,
            },
            unit_amount: totalAmount * 100,
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: booking.id,
        paymentId: payment.id,
        customerId: authResult.user.id,
        providerId: provider.id,
        providerName: provider.business_name,
        serviceId: service.id,
        slotStartsAt: slot.startsAt,
        sessionPriceAud: String(sessionPrice),
        platformFeeAud: String(PLATFORM_FEE_AUD),
      },
      success_url: `${appUrl}/bookings?success=true&bookingId=${booking.id}&providerId=${provider.id}&slot=${encodeURIComponent(slot.startsAt)}`,
      cancel_url: `${appUrl}/bookings?cancelled=true&bookingId=${booking.id}&providerId=${provider.id}&slot=${encodeURIComponent(slot.startsAt)}`,
    });

    await supabase
      .from("payments")
      .update({
        stripe_session_id: session.id,
      })
      .eq("id", payment.id);

    return NextResponse.json({ url: session.url });
  } catch {
    return NextResponse.json({ error: "Unable to create checkout session" }, { status: 500 });
  }
}
