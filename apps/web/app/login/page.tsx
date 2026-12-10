"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState<"merchant" | "admin" | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.role === "admin" || user.role === "ops" ? "/admin" : "/dashboard");
    }
  }, [loading, user, router]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await login(email, password);
      router.replace(result.user.role === "admin" || result.user.role === "ops" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function useDemo(kind: "merchant" | "admin") {
    setDemoLoading(kind);
    setError(null);
    try {
      const response = await fetch("/api/auth/demo-credentials");
      if (!response.ok) throw new Error("Demo credentials are not available");
      const data = (await response.json()) as {
        merchant: { email: string; password: string };
        admin: { email: string; password: string };
      };
      const chosen = data[kind];
      const result = await login(chosen.email, chosen.password);
      router.replace(result.user.role === "admin" || result.user.role === "ops" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setDemoLoading(null);
    }
  }

  return (
    <AuthShell>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
          Welcome back
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Sign in to BD Blockchain AnchorPay
        </h1>
        <p className="mt-1.5 text-sm text-base-content/55">
          Open your merchant dashboard and settlement ledger.
        </p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              className="input input-bordered w-full bg-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">
              Password
            </span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="input input-bordered w-full bg-white pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/35 hover:text-base-content/70"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {error ? (
            <div className="rounded-xl border border-error/20 bg-error/5 px-3.5 py-2.5 text-xs text-error">
              {error}
            </div>
          ) : null}

          <button type="submit" disabled={submitting} className="btn btn-primary w-full gap-2">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting ? "Signing in…" : "Sign in"}
            {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-base-300" />
          <span className="text-[10px] uppercase tracking-wider text-base-content/35">
            Try the demo
          </span>
          <span className="h-px flex-1 bg-base-300" />
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => void useDemo("merchant")}
            disabled={demoLoading !== null}
            className="btn btn-outline btn-sm gap-1.5"
          >
            {demoLoading === "merchant" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Merchant demo
          </button>
          <button
            type="button"
            onClick={() => void useDemo("admin")}
            disabled={demoLoading !== null}
            className="btn btn-outline btn-sm gap-1.5"
          >
            {demoLoading === "admin" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Admin demo
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-base-300 bg-white p-3 text-[10.5px] leading-5 text-base-content/45">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          Demo credentials are exposed only in development. Rotate them before any shared deploy.
        </div>

        <p className="mt-6 text-center text-xs text-base-content/50">
          New to BD Blockchain AnchorPay?{" "}
          <Link href="/register" className="font-medium text-teal-700 hover:text-teal-800">
            Create a sandbox account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
