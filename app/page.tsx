import Link from "next/link";
import Image from "next/image";
import { Search, MapPin, ShieldCheck, ChevronRight } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { bookingSlots } from "@/lib/booking";
import { getCategories, getFeaturedProviders, getProviders } from "@/lib/providers";
import { ProviderCard } from "@/components/providers/ProviderCard";
import { BookingPreview } from "@/components/bookings/BookingPreview";
import { ProviderStats } from "@/components/dashboard/ProviderStats";

export default async function Home() {
  const [categories, featuredProviders, allProviders] = await Promise.all([
    getCategories(),
    getFeaturedProviders(),
    getProviders(),
  ]);
  const previewProvider = featuredProviders[2] ?? featuredProviders[0] ?? allProviders[0];

  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto max-w-7xl px-5 py-8">
        <section className="grid items-center gap-8 py-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border bg-white px-4 py-2 text-sm text-slate-600 shadow-sm">
              <ShieldCheck size={16} className="text-emerald-600" /> Verified wellness providers across Australia
            </div>
            <h2 className="max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">
              Book trusted wellness services from one modern marketplace.
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              Search coaches, nutritionists, yoga trainers, therapists, and wellness brands. Book appointments, pay securely, and manage everything in one place.
            </p>
            <Card className="mt-7 border-0 shadow-lg">
              <CardContent className="grid gap-3 p-3 md:grid-cols-[1fr_1fr_auto]">
                <div className="flex items-center gap-3 rounded-2xl bg-slate-100 px-4 py-3">
                  <Search size={20} className="text-slate-500" />
                  <span className="text-sm text-slate-500">Search service or provider</span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-slate-100 px-4 py-3">
                  <MapPin size={20} className="text-slate-500" />
                  <span className="text-sm text-slate-500">Location in Australia</span>
                </div>
                <Link href="/providers"><Button className="px-8 py-6">Search</Button></Link>
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden border-0 shadow-xl">
            <div className="relative h-64">
              <Image src="https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=1200&auto=format&fit=crop" alt="Wellness session" fill className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="text-sm opacity-90">Featured wellness experience</p>
                <h3 className="text-2xl font-bold">Mindfulness Reset Session</h3>
              </div>
            </div>
            <CardContent className="space-y-4 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold">Available this week</p>
                  <p className="text-sm text-slate-500">Online or in-person booking</p>
                </div>
                <div className="rounded-2xl bg-emerald-50 px-4 py-2 font-semibold text-emerald-700">AUD {previewProvider?.price ?? 55}</div>
              </div>
              <Link href={`/provider/${previewProvider?.slug ?? "grace-miller"}`}><Button className="w-full bg-slate-900 py-6 hover:bg-slate-800">View Booking</Button></Link>
            </CardContent>
          </Card>
        </section>

        <section className="py-8">
          <h3 className="text-2xl font-bold">Explore wellness categories</h3>
          <p className="text-slate-500">Marketplace browsing and category discovery.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {categories.map((cat, index) => (
              <span key={cat} className={`rounded-full px-5 py-3 text-sm font-medium shadow-sm ${index === 0 ? "bg-emerald-600 text-white" : "bg-white text-slate-600"}`}>{cat}</span>
            ))}
          </div>
        </section>

        <section className="grid gap-6 py-8 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="mb-5 flex items-end justify-between">
              <div>
                <h3 className="text-2xl font-bold">Recommended providers</h3>
                <p className="text-slate-500">Sample marketplace listing UI.</p>
              </div>
              <Link href="/providers"><Button variant="ghost" className="hidden md:flex">View all <ChevronRight size={16} /></Button></Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {featuredProviders.map((provider) => <ProviderCard key={provider.id} provider={provider} />)}
            </div>
          </div>
          <aside className="space-y-5">
            {previewProvider ? <BookingPreview provider={previewProvider} slot={bookingSlots[2].startsAt} /> : null}
            <ProviderStats />
          </aside>
        </section>
      </main>
    </div>
  );
}
