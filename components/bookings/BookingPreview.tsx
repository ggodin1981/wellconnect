"use client";

import { useState } from "react";
import { Calendar, CreditCard } from "lucide-react";
import { formatBookingDate, getBookingTotal, PLATFORM_FEE_AUD } from "@/lib/booking";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getBrowserSupabaseClient } from "@/lib/supabase";
import type { Provider } from "@/types/provider";

type BookingPreviewProps = {
  provider: Provider;
  slot: string;
};

export function BookingPreview({ provider, slot }: BookingPreviewProps) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleCheckout() {
    setIsLoading(true);

    try {
      const supabase = getBrowserSupabaseClient();

      if (!supabase) {
        throw new Error("Supabase is not configured.");
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const redirectTo = encodeURIComponent(`/bookings?providerId=${provider.id}&slot=${encodeURIComponent(slot)}`);
        window.location.href = `/login?redirect=${redirectTo}`;
        return;
      }

      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          providerId: provider.id,
          slot,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.url) {
        throw new Error(data.error || "Unable to start checkout.");
      }

      window.location.href = data.url;
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      window.alert("Checkout could not be started. Check your Stripe configuration and try again.");
    }
  }

  return (
    <Card className="border-0">
      <CardContent>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold">Booking Preview</h3>
            <p className="text-sm text-slate-500">Customer checkout flow</p>
          </div>
          <Calendar className="text-emerald-600" />
        </div>
        <div className="space-y-3 rounded-2xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between"><span>Provider</span><strong>{provider.name}</strong></div>
          <div className="flex justify-between"><span>Service</span><strong>{provider.serviceName ?? `${provider.category} Session`}</strong></div>
          <div className="flex justify-between"><span>Date</span><strong>{formatBookingDate(slot)}</strong></div>
          <div className="flex justify-between"><span>Session</span><strong>AUD {provider.price}</strong></div>
          <div className="flex justify-between"><span>Platform fee</span><strong>AUD {PLATFORM_FEE_AUD}</strong></div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-base"><span>Total</span><strong>AUD {getBookingTotal(provider.price)}</strong></div>
        </div>
        <Button className="mt-5 w-full py-6" onClick={handleCheckout} disabled={isLoading}>
          <CreditCard size={18} />
          {isLoading ? "Redirecting..." : "Pay with Stripe"}
        </Button>
      </CardContent>
    </Card>
  );
}
