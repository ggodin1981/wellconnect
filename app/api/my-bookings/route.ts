import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase";

type BookingRow = {
  id: string;
  provider_id: string;
  service_id: string;
  booking_date: string;
  status: string;
  total_amount: number | string;
  created_at: string;
};

type ProviderRow = {
  id: string;
  business_name: string;
};

type ServiceRow = {
  id: string;
  name: string;
};

type PaymentRow = {
  booking_id: string;
  status: string;
};

export async function GET(request: Request) {
  const authResult = await requireAuthenticatedUser(request);

  if (!authResult.user) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const supabase = getSupabaseAdminClient();

  if (!supabase) {
    return NextResponse.json({ error: "Supabase admin access is not configured." }, { status: 500 });
  }

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("id, provider_id, service_id, booking_date, status, total_amount, created_at")
    .eq("customer_id", authResult.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Unable to load your bookings." }, { status: 500 });
  }

  const bookingRows = (bookings as BookingRow[] | null) ?? [];
  const providerIds = [...new Set(bookingRows.map((booking) => booking.provider_id))];
  const serviceIds = [...new Set(bookingRows.map((booking) => booking.service_id))];
  const bookingIds = bookingRows.map((booking) => booking.id);

  const [{ data: providers }, { data: services }, { data: payments }] = await Promise.all([
    providerIds.length
      ? supabase.from("provider_profiles").select("id, business_name").in("id", providerIds)
      : Promise.resolve({ data: [] as ProviderRow[], error: null }),
    serviceIds.length
      ? supabase.from("services").select("id, name").in("id", serviceIds)
      : Promise.resolve({ data: [] as ServiceRow[], error: null }),
    bookingIds.length
      ? supabase.from("payments").select("booking_id, status").in("booking_id", bookingIds)
      : Promise.resolve({ data: [] as PaymentRow[], error: null }),
  ]);

  const providersById = new Map(((providers as ProviderRow[] | null) ?? []).map((provider) => [provider.id, provider]));
  const servicesById = new Map(((services as ServiceRow[] | null) ?? []).map((service) => [service.id, service]));
  const paymentsByBookingId = new Map(((payments as PaymentRow[] | null) ?? []).map((payment) => [payment.booking_id, payment]));

  const items = bookingRows.map((booking) => ({
    id: booking.id,
    bookingDate: booking.booking_date,
    status: booking.status,
    totalAmount: Number(booking.total_amount),
    providerName: providersById.get(booking.provider_id)?.business_name ?? "Provider",
    serviceName: servicesById.get(booking.service_id)?.name ?? "Session",
    paymentStatus: paymentsByBookingId.get(booking.id)?.status ?? "pending",
  }));

  return NextResponse.json({ items });
}
