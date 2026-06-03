import { NavBar } from "@/components/NavBar";
import { ProviderCard } from "@/components/providers/ProviderCard";
import { Input } from "@/components/ui/input";
import { getCategories, getProviders } from "@/lib/providers";

type ProvidersPageProps = {
  searchParams: Promise<{
    category?: string;
    location?: string;
    q?: string;
  }>;
};

export default async function ProvidersPage({ searchParams }: ProvidersPageProps) {
  const params = await searchParams;
  const [categories, providers] = await Promise.all([
    getCategories(),
    getProviders({
      category: params.category,
      location: params.location,
      query: params.q,
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-8">
          <h1 className="text-4xl font-bold">Find wellness providers</h1>
          <p className="mt-3 text-slate-600">Browse verified wellness brands and professionals in Australia.</p>
        </div>
        <form className="mb-6 grid gap-3 md:grid-cols-[1fr_260px_auto]">
          <Input name="q" defaultValue={params.q} placeholder="Search coaching, yoga, nutrition..." />
          <Input name="location" defaultValue={params.location} placeholder="Location" />
          <button className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800" type="submit">
            Search
          </button>
        </form>
        <div className="mb-8 flex flex-wrap gap-3">
          {categories.map((cat) => {
            const isActive = params.category === cat;
            const url = new URLSearchParams();

            if (params.q) url.set("q", params.q);
            if (params.location) url.set("location", params.location);
            if (!isActive) url.set("category", cat);

            return (
              <a
                key={cat}
                href={`/providers${url.toString() ? `?${url.toString()}` : ""}`}
                className={`rounded-full px-4 py-2 text-sm shadow-sm ${isActive ? "bg-emerald-600 text-white" : "bg-white text-slate-600"}`}
              >
                {cat}
              </a>
            );
          })}
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {providers.map((provider) => <ProviderCard key={provider.id} provider={provider} />)}
        </div>
        {!providers.length ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">
            No providers matched this search. Try a broader category or location.
          </div>
        ) : null}
      </main>
    </div>
  );
}
