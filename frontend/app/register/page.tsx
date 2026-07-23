"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Turnstile from "@/components/Turnstile";

const rules = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "An uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "A number", test: (p: string) => /[0-9]/.test(p) },
];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const allValid = rules.every((r) => r.test(password));

  const submit = async () => {
    setError("");
    if (!captchaToken) {
      setError("Please complete the CAPTCHA.");
      return;
    }
    setLoading(true);
    try {
      await api("/auth/register", {
        method: "POST",
        body: { name, email, password, captchaToken },
      });
      setSuccess(true);
      // Redirect to login after 2 seconds
      setTimeout(() => router.push("/login"), 2000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-emerald-100">
          <svg className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="mt-4 text-xl font-semibold text-neutral-900">
          Account created successfully!
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Redirecting you to the sign in page…
        </p>
        <div className="mt-4">
          <div className="h-1 w-full overflow-hidden rounded-full bg-neutral-100">
            <div className="h-full animate-[progress_2s_linear] rounded-full bg-emerald-500" />
          </div>
        </div>
        <Link
          href="/login"
          className="mt-4 inline-block text-sm text-emerald-600 hover:underline"
        >
          Go to sign in now →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Create account</h1>

      <div className="mt-8 space-y-4">
        <Input
          id="name"
          label="Full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
        />
        <Input
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="off"
        />
        <Input
          id="password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {/* Password rules */}
        <ul className="space-y-1.5">
          {rules.map((r) => {
            const ok = r.test(password);
            return (
              <li key={r.label} className="flex items-center gap-2 text-xs">
                <span className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors ${
                  ok ? "bg-emerald-500 text-white" : "border border-neutral-300"
                }`}>
                  {ok && "✓"}
                </span>
                <span className={ok ? "text-neutral-700" : "text-neutral-400"}>
                  {r.label}
                </span>
              </li>
            );
          })}
        </ul>

        <Turnstile onVerify={setCaptchaToken} />

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <Button
          className="w-full"
          loading={loading}
          disabled={!allValid || !captchaToken || !name || !email}
          onClick={submit}
        >
          Create account
        </Button>

        <p className="text-center text-sm text-neutral-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-emerald-600 underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}