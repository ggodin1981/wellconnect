import { formatBookingDate, getBookingSlot } from "@/lib/booking";
import { NavBar } from "@/components/NavBar";
import { BookingHistory } from "@/components/bookings/BookingHistory";
import { BookingPreview } from "@/components/bookings/BookingPreview";
import { Card, CardContent } from "@/components/ui/card";
import { getProviderById } from "@/lib/providers";

type BookingsPageProps = {
  searchParams: Promise<{
    providerId?: string;
    slot?: string;
    success?: string;
    cancelled?: string;
    demo?: string;
    bookingId?: string;
  }>;
};

export default async function BookingsPage({ searchParams }: BookingsPageProps) {
  const params = await searchParams;
  const provider = await getProviderById(params.providerId);
  const slot = getBookingSlot(params.slot);
  const isSuccess = params.success === "true";
  const isCancelled = params.cancelled === "true";
  const isDemo = params.demo === "true";
  const formattedSlot = formatBookingDate(slot.startsAt);

  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto max-w-5xl px-5 py-10">
        <h1 className="text-4xl font-bold">Bookings</h1>
        <p className="mt-3 text-slate-600">Review your booking, complete checkout, and track saved reservations.</p>
        {isSuccess ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            Payment returned successfully for {provider.name}. Your Stripe webhook should confirm the final booking state.
          </div>
        ) : null}
        {isCancelled ? (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Checkout was cancelled before payment was completed.
          </div>
        ) : null}
        {isDemo ? (
          <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
            Demo checkout mode is active. Booking {params.bookingId ?? "pending"} was created, but no live Stripe payment was captured because placeholder keys are still in use.
          </div>
        ) : null}
        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_360px]">
          <Card className="border-0">
            <CardContent>
              <h2 className="text-xl font-bold">Customer Details</h2>
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Sign in before checkout so each booking can be saved to your Supabase account.</div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Once Stripe webhooks are configured, payment status will move from pending to confirmed automatically.</div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Provider: {provider.name}</div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Session: {provider.serviceName ?? `${provider.category} Session`}</div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Schedule: {formattedSlot}</div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Notes: I prefer an online session.</div>
              </div>
            </CardContent>
          </Card>
          <BookingPreview provider={provider} slot={slot.startsAt} />
        </div>
        <div className="mt-10">
          <BookingHistory />
        </div>
      </main>
    </div>
  );
}
