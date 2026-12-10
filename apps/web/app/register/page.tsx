"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

const businessTypes = [
  { value: "marketplace", label: "Marketplace" },
  { value: "ecommerce", label: "E-commerce" },
  { value: "education", label: "Education" },
  { value: "healthcare", label: "Healthcare" },
  { value: "ngo", label: "NGO" },
  { value: "saas", label: "SaaS / global services" },
  { value: "other", label: "Other" },
];

export default function RegisterPage() {
  const router = useRouter();
  const { register, user, loading } = useAuth();
  const [form, setForm] = useState({
    full_name: "",
    business_name: "",
    email: "",
    password: "",
    business_type: "marketplace",
    website: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!accepted) {
      setError("Please accept the sandbox terms to continue.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await register({
        ...form,
        website: form.website || undefined,
      });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to create your account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
          Create account
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Start in the sandbox</h1>
        <p className="mt-1.5 text-sm text-base-content/55">
          Your merchant profile is created automatically in local development.
        </p>

        <form onSubmit={onSubmit} className="mt-7 space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">
                Your name
              </span>
              <input
                required
                value={form.full_name}
                onChange={(event) => update("full_name", event.target.value)}
                placeholder="Nusrat Karim"
                className="input input-bordered w-full bg-white"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">
                Business name
              </span>
              <input
                required
                value={form.business_name}
                onChange={(event) => update("business_name", event.target.value)}
                placeholder="Nokshi Mart"
                className="input input-bordered w-full bg-white"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              placeholder="you@company.com"
              className="input input-bordered w-full bg-white"
            />
          </label>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">
                Business type
              </span>
              <select
                value={form.business_type}
                onChange={(event) => update("business_type", event.target.value)}
                className="select select-bordered w-full bg-white"
              >
                {businessTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">
                Website <span className="font-normal text-base-content/35">(optional)</span>
              </span>
              <input
                type="url"
                value={form.website}
                onChange={(event) => update("website", event.target.value)}
                placeholder="https://"
                className="input input-bordered w-full bg-white"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-base-content/60">
              Password
            </span>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update("password", event.target.value)}
                placeholder="At least 8 characters"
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

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-base-300 bg-white p-3">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="checkbox checkbox-sm checkbox-primary mt-0.5"
            />
            <span className="text-[10.5px] leading-5 text-base-content/50">
              I understand this is a sandbox reference implementation. Live payments require a
              licensed PSO/PSP partner, bank/MFS agreements and PCI DSS validation.
            </span>
          </label>

          {error ? (
            <div className="rounded-xl border border-error/20 bg-error/5 px-3.5 py-2.5 text-xs text-error">
              {error}
            </div>
          ) : null}

          <button type="submit" disabled={submitting} className="btn btn-primary w-full gap-2">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
            {submitting ? "Creating account…" : "Create sandbox account"}
            {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-base-content/50">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-teal-700 hover:text-teal-800">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
