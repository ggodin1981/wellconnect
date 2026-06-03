import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase";

type ProviderProfileRow = {
  id: string;
  business_name: string;
};

type BookingRow = {
  id: string;
  customer_id: string;
  service_id: string;
  booking_date: string;
  status: string;
  total_amount: number | string;
};

type ProfileRow = {
  id: string;
  full_name: string;
};

type ServiceRow = {
  id: string;
  name: string;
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

  const { data: providerProfile } = await supabase
    .from("provider_profiles")
    .select("id, business_name")
    .eq("user_id", authResult.user.id)
    .maybeSingle();

  if (!providerProfile) {
    return NextResponse.json({
      providerName: null,
      stats: {
        bookings: 0,
        revenue: 0,
        confirmed: 0,
        pending: 0,
      },
      recentBookings: [],
      missingProviderProfile: true,
    });
  }

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("id, customer_id, service_id, booking_date, status, total_amount")
    .eq("provider_id", (providerProfile as ProviderProfileRow).id)
    .order("booking_date", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Unable to load your provider dashboard." }, { status: 500 });
  }

  const bookingRows = (bookings as BookingRow[] | null) ?? [];
  const customerIds = [...new Set(bookingRows.map((booking) => booking.customer_id))];
  const serviceIds = [...new Set(bookingRows.map((booking) => booking.service_id))];

  const [{ data: customers }, { data: services }] = await Promise.all([
    customerIds.length
      ? supabase.from("profiles").select("id, full_name").in("id", customerIds)
      : Promise.resolve({ data: [] as ProfileRow[], error: null }),
    serviceIds.length
      ? supabase.from("services").select("id, name").in("id", serviceIds)
      : Promise.resolve({ data: [] as ServiceRow[], error: null }),
  ]);

  const customersById = new Map(((customers as ProfileRow[] | null) ?? []).map((customer) => [customer.id, customer]));
  const servicesById = new Map(((services as ServiceRow[] | null) ?? []).map((service) => [service.id, service]));

  const stats = bookingRows.reduce(
    (summary, booking) => {
      summary.bookings += 1;
      summary.revenue += Number(booking.total_amount);

      if (booking.status === "confirmed" || booking.status === "completed") {
        summary.confirmed += 1;
      }

      if (booking.status === "pending") {
        summary.pending += 1;
      }

      return summary;
    },
    {
      bookings: 0,
      revenue: 0,
      confirmed: 0,
      pending: 0,
    },
  );

  const recentBookings = bookingRows.slice(0, 5).map((booking) => ({
    id: booking.id,
    bookingDate: booking.booking_date,
    status: booking.status,
    totalAmount: Number(booking.total_amount),
    customerName: customersById.get(booking.customer_id)?.full_name ?? "Customer",
    serviceName: servicesById.get(booking.service_id)?.name ?? "Session",
  }));

  return NextResponse.json({
    providerName: (providerProfile as ProviderProfileRow).business_name,
    stats,
    recentBookings,
    missingProviderProfile: false,
  });
}
