"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getBrowserSupabaseClient } from "@/lib/supabase";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    const supabase = getBrowserSupabaseClient();

    if (!supabase) {
      setErrorMessage("Supabase is not configured. Add your project keys to continue.");
      setIsLoading(false);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMessage(error.message);
      setIsLoading(false);
      return;
    }

    const redirectTo = searchParams.get("redirect") || "/bookings";
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto flex max-w-md items-center px-5 py-16">
        <Card className="w-full border-0">
          <CardContent>
            <h1 className="text-3xl font-bold">Login</h1>
            <p className="mt-2 text-sm text-slate-500">Sign in with Supabase Auth to manage bookings and payments.</p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Input
                placeholder="Email address"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <Input
                placeholder="Password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              {errorMessage ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {errorMessage}
                </div>
              ) : null}
              <Button className="w-full" disabled={isLoading} type="submit">
                {isLoading ? "Signing in..." : "Login"}
              </Button>
            </form>
            <p className="mt-5 text-sm text-slate-500">No account? <Link className="font-semibold text-emerald-700" href="/register">Register</Link></p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
