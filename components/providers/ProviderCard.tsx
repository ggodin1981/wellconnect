import Image from "next/image";
import Link from "next/link";
import { Heart, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Provider } from "@/types/provider";

export function ProviderCard({ provider }: { provider: Provider }) {
  return (
    <Card className="overflow-hidden border-0 transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-44">
        <Image src={provider.image} alt={provider.name} fill className="object-cover" />
        <button className="absolute right-4 top-4 rounded-full bg-white/90 p-2 shadow-sm">
          <Heart size={18} />
        </button>
      </div>
      <CardContent className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <Badge>{provider.category}</Badge>
          <span className="flex items-center gap-1 text-sm font-semibold"><Star size={15} className="fill-current" /> {provider.rating}</span>
        </div>
        <h4 className="text-lg font-bold">{provider.name}</h4>
        <p className="text-sm text-slate-500">{provider.role}</p>
        <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><MapPin size={15} /> {provider.location}</p>
        <div className="mt-5 flex items-center justify-between">
          <p className="font-bold">AUD {provider.price}<span className="text-xs font-normal text-slate-500"> / session</span></p>
          <Link href={`/provider/${provider.slug}`}><Button size="sm" className="bg-slate-900 hover:bg-slate-800">Book</Button></Link>
        </div>
      </CardContent>
    </Card>
  );
}
