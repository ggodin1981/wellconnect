"use client";

import { useEffect, useState } from "react";
import { formatBookingDate } from "@/lib/booking";
import { getBrowserSupabaseClient } from "@/lib/supabase";
import { Card, CardContent } from "@/components/ui/card";

type BookingHistoryItem = {
  id: string;
  bookingDate: string;
  status: string;
  totalAmount: number;
  providerName: string;
  serviceName: string;
  paymentStatus: string;
};

export function BookingHistory() {
  const [bookings, setBookings] = useState<BookingHistoryItem[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadBookings() {
      const supabase = getBrowserSupabaseClient();

      if (!supabase) {
        setErrorMessage("Supabase is not configured yet.");
        setIsLoading(false);
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setErrorMessage("Sign in to see your saved bookings.");
        setIsLoading(false);
        return;
      }

      const response = await fetch("/api/my-bookings", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || "Unable to load your bookings.");
        setIsLoading(false);
        return;
      }

      setBookings(data.items ?? []);
      setIsLoading(false);
    }

    loadBookings();
  }, []);

  return (
    <Card className="border-0">
      <CardContent>
        <h2 className="text-xl font-bold">Your Booking History</h2>
        <p className="mt-2 text-sm text-slate-500">Saved bookings pulled from Supabase for the signed-in customer.</p>
        {isLoading ? (
          <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Loading bookings...</div>
        ) : null}
        {!isLoading && errorMessage ? (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">{errorMessage}</div>
        ) : null}
        {!isLoading && !errorMessage && !bookings.length ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
            No saved bookings yet. Complete checkout once you have a real provider profile and service in Supabase.
          </div>
        ) : null}
        {!isLoading && bookings.length ? (
          <div className="mt-5 space-y-3">
            {bookings.map((booking) => (
              <div key={booking.id} className="rounded-2xl bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{booking.providerName}</p>
                    <p className="text-sm text-slate-500">{booking.serviceName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">AUD {booking.totalAmount}</p>
                    <p className="text-sm text-slate-500">{formatBookingDate(booking.bookingDate)}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-white px-3 py-1 text-slate-600">Booking: {booking.status}</span>
                  <span className="rounded-full bg-white px-3 py-1 text-slate-600">Payment: {booking.paymentStatus}</span>
                  <span className="rounded-full bg-white px-3 py-1 text-slate-600">ID: {booking.id}</span>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
