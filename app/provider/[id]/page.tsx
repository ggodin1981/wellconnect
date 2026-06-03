import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, MapPin, Star } from "lucide-react";
import { bookingSlots, formatBookingDate, getBookingTotal, PLATFORM_FEE_AUD } from "@/lib/booking";
import { NavBar } from "@/components/NavBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getProviderBySlug } from "@/lib/providers";

export default async function ProviderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const provider = await getProviderBySlug(id);
  if (!provider) notFound();

  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_360px]">
        <section>
          <Card className="overflow-hidden border-0">
            <div className="relative h-80">
              <Image src={provider.image} alt={provider.name} fill className="object-cover" />
            </div>
            <CardContent>
              <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">{provider.category}</span>
                <span className="flex items-center gap-1"><Star size={16} className="fill-current" /> {provider.rating}</span>
                <span className="flex items-center gap-1"><MapPin size={16} /> {provider.location}</span>
              </div>
              <h1 className="text-4xl font-bold">{provider.name}</h1>
              <p className="mt-2 text-lg text-slate-600">{provider.role}</p>
              <p className="mt-6 max-w-3xl leading-8 text-slate-600">{provider.bio}</p>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {["Online Session", "In-person Booking", "Wellness Plan"].map((service) => (
                  <div key={service} className="rounded-2xl bg-slate-50 p-5">
                    <h3 className="font-bold">{service}</h3>
                    <p className="mt-2 text-sm text-slate-500">Demo service package for marketplace booking flow.</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
        <aside>
          <Card className="sticky top-24 border-0">
            <CardContent>
              <h2 className="text-xl font-bold">Book a session</h2>
              <p className="mt-2 text-sm text-slate-500">Select a schedule and continue to secure checkout.</p>
              <div className="mt-5 space-y-3">
                {bookingSlots.map((slot) => (
                  <Link
                    key={slot.id}
                    href={`/bookings?providerId=${provider.id}&slot=${encodeURIComponent(slot.startsAt)}`}
                    className="flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left text-sm hover:border-emerald-500"
                  >
                    <Calendar size={18} className="text-emerald-600" /> {formatBookingDate(slot.startsAt)}
                  </Link>
                ))}
              </div>
              <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                <div className="flex justify-between text-sm"><span>Session</span><strong>AUD {provider.price}</strong></div>
                <div className="mt-2 flex justify-between text-sm"><span>Platform fee</span><strong>AUD {PLATFORM_FEE_AUD}</strong></div>
                <div className="mt-3 flex justify-between border-t pt-3 font-bold"><span>Total</span><span>AUD {getBookingTotal(provider.price)}</span></div>
              </div>
              <Link href={`/bookings?providerId=${provider.id}&slot=${encodeURIComponent(bookingSlots[0].startsAt)}`}><Button className="mt-5 w-full py-6">Continue Booking</Button></Link>
            </CardContent>
          </Card>
        </aside>
      </main>
    </div>
  );
}
