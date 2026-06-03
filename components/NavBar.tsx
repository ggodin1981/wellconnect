"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export function NavBar() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    const supabase = getBrowserSupabaseClient();

    if (!supabase) {
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    const supabase = getBrowserSupabaseClient();

    if (!supabase) {
      return;
    }

    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold">WellConnect</h1>
            <p className="text-xs text-slate-500">Australia wellness marketplace</p>
          </div>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
          <Link href="/providers">Find Providers</Link>
          <Link href="/bookings">Bookings</Link>
          <Link href="/dashboard">Dashboard</Link>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {userEmail ? (
            <>
              <span className="max-w-48 truncate text-sm text-slate-500">{userEmail}</span>
              <Button variant="ghost" onClick={handleSignOut}>
                <LogOut size={16} />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login"><Button variant="ghost">Login</Button></Link>
              <Link href="/register"><Button>Join as Provider</Button></Link>
            </>
          )}
        </div>
        <Menu className="md:hidden" />
      </div>
    </header>
  );
}
