"use client";
 
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Turnstile from "@/components/Turnstile"; // NEW
 
export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState(""); // NEW
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
 
  const submit = async () => {
    setError("");
    if (!captchaToken) {
      setError("Please complete the CAPTCHA.");
      return;
    }
    setLoading(true);
    try {
      const res = await api<{ mfaRequired?: boolean; mfaToken?: string }>(
        "/auth/login",
        {
          method: "POST",
          body: { email, password, captchaToken }, // captchaToken added
        }
      );
      if (res.mfaRequired && res.mfaToken) {
        setMfaToken(res.mfaToken);
      } else {
        await refresh();
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };
 
  const submitOtp = async () => {
    setError("");
    setLoading(true);
    try {
      await api("/auth/mfa/verify", {
        method: "POST",
        body: { mfaToken, code: otp },
      });
      await refresh();
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid code");
    } finally {
      setLoading(false);
    }
  };
 
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
 
      {!mfaToken ? (
        <div className="mt-8 space-y-4">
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
 
          {/* NEW  CAPTCHA */}
          <Turnstile onVerify={setCaptchaToken} />
 
          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
 
          <Button
            className="w-full"
            loading={loading}
            disabled={!captchaToken}
            onClick={submit}
          >
            Sign in
          </Button>
 
          <p className="text-center text-sm text-neutral-500">
            No account?{" "}
            <Link
              href="/register"
              className="font-medium text-emerald-600 underline-offset-4 hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          <p className="text-sm text-neutral-600">
            Enter the 6-digit code from your authenticator app.
          </p>
          <Input
            id="otp"
            label="Authentication code"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            inputMode="numeric"
            maxLength={6}
          />
          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <Button className="w-full" loading={loading} onClick={submitOtp}>
            Verify
          </Button>
        </div>
      )}
    </div>
  );
}
