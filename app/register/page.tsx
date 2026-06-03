"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getBrowserSupabaseClient } from "@/lib/supabase";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "provider">("customer");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    const supabase = getBrowserSupabaseClient();

    if (!supabase) {
      setErrorMessage("Supabase is not configured. Add your project keys to continue.");
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
        },
      },
    });

    if (error) {
      setErrorMessage(error.message);
      setIsLoading(false);
      return;
    }

    if (!data.session) {
      setSuccessMessage("Account created. Check your email to confirm your account, then sign in.");
      setIsLoading(false);
      return;
    }

    const redirectTo = searchParams.get("redirect") || (role === "provider" ? "/dashboard" : "/bookings");
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main className="mx-auto flex max-w-md items-center px-5 py-16">
        <Card className="w-full border-0">
          <CardContent>
            <h1 className="text-3xl font-bold">Create account</h1>
            <p className="mt-2 text-sm text-slate-500">Register as a customer or provider and let Supabase create your profile.</p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Input
                placeholder="Full name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />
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
                minLength={8}
                required
              />
              <select
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-emerald-500"
                value={role}
                onChange={(event) => setRole(event.target.value as "customer" | "provider")}
              >
                <option value="customer">Customer account</option>
                <option value="provider">Provider account</option>
              </select>
              {errorMessage ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {errorMessage}
                </div>
              ) : null}
              {successMessage ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {successMessage}
                </div>
              ) : null}
              <Button className="w-full" disabled={isLoading} type="submit">
                {isLoading ? "Creating account..." : "Create Account"}
              </Button>
            </form>
            <p className="mt-5 text-sm text-slate-500">Already registered? <Link className="font-semibold text-emerald-700" href="/login">Login</Link></p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterContent />
    </Suspense>
  );
}
