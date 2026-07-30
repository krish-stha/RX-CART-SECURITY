"use client";

import {
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import Link from "next/link";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  api,
  ApiError,
} from "@/lib/api";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

import MathCaptcha, {
  type MathCaptchaValue,
} from "@/components/MathCaptcha";

export default function LoginPage() {
  const router = useRouter();

  const {
    refresh,
  } = useAuth();

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    password,
    setPassword,
  ] = useState("");

  const [
    captchaRequired,
    setCaptchaRequired,
  ] = useState(false);

  const [
    captcha,
    setCaptcha,
  ] =
    useState<MathCaptchaValue | null>(
      null
    );

  const [
    captchaRefreshKey,
    setCaptchaRefreshKey,
  ] = useState(0);

  const [
    error,
    setError,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    mfaToken,
    setMfaToken,
  ] =
    useState<string | null>(null);

  const [
    otp,
    setOtp,
  ] = useState("");

  const refreshCaptcha =
    (): void => {
      setCaptcha(null);

      setCaptchaRefreshKey(
        (currentValue) =>
          currentValue + 1
      );
    };

  const submit =
    async (): Promise<void> => {
      setError("");

      if (!email.trim()) {
        setError(
          "Enter your email address."
        );

        return;
      }

      if (!password) {
        setError(
          "Enter your password."
        );

        return;
      }

      if (
        captchaRequired &&
        !captcha
      ) {
        setError(
          "Solve the security question."
        );

        return;
      }

      setLoading(true);

      try {
        const response = await api<{
          mfaRequired?: boolean;
          mfaToken?: string;
        }>("/auth/login", {
          method: "POST",

          body: {
            email,
            password,

            ...(captchaRequired &&
            captcha
              ? {
                  captchaId:
                    captcha.challengeId,

                  captchaAnswer:
                    captcha.answer,
                }
              : {}),
          },
        });

        if (
          response.mfaRequired &&
          response.mfaToken
        ) {
          setMfaToken(
            response.mfaToken
          );

          setCaptchaRequired(false);
          setCaptcha(null);
          setError("");

          return;
        }

        await refresh();

        const account =
          await api<{
            user: {
              passwordExpired: boolean;
            };
          }>("/auth/me");

        router.push(
          account.user.passwordExpired
            ? "/account/security?passwordExpired=1"
            : "/"
        );

        router.refresh();
      } catch (requestError) {
        if (
          requestError instanceof
            ApiError
        ) {
          if (
            requestError.status ===
            428
          ) {
            setCaptchaRequired(true);

            setError(
              requestError.message
            );

            refreshCaptcha();

            return;
          }

          setError(
            requestError.message
          );
        } else {
          setError("Login failed");
        }

        /*
         * Once CAPTCHA is active, every submitted challenge is single-use.
         * Load another question after every rejected login.
         */
        if (captchaRequired) {
          refreshCaptcha();
        }
      } finally {
        setLoading(false);
      }
    };

  const submitOtp =
    async (): Promise<void> => {
      setError("");

      if (
        !mfaToken ||
        !/^\d{6}$/.test(otp)
      ) {
        setError(
          "Enter the 6-digit authentication code."
        );

        return;
      }

      setLoading(true);

      try {
        await api(
          "/auth/login/mfa",
          {
            method: "POST",

            body: {
              mfaToken,
              code: otp,
            },
          }
        );

        await refresh();

        const account =
          await api<{
            user: {
              passwordExpired: boolean;
            };
          }>("/auth/me");

        router.push(
          account.user.passwordExpired
            ? "/account/security?passwordExpired=1"
            : "/"
        );

        router.refresh();
      } catch (requestError) {
        setError(
          requestError instanceof
            ApiError
            ? requestError.message
            : "Invalid verification code"
        );
      } finally {
        setLoading(false);
      }
    };

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">
        Sign in
      </h1>

      {!mfaToken ? (
        <div className="mt-8 space-y-4">
          <Input
            id="email"
            label="Email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(
                event.target.value
              );
            }}
            autoComplete="email"
          />

          <Input
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(
                event.target.value
              );
            }}
            autoComplete="current-password"
          />

          {captchaRequired && (
            <MathCaptcha
              refreshKey={
                captchaRefreshKey
              }
              onChange={setCaptcha}
            />
          )}

          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-emerald-600 underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            className="w-full"
            loading={loading}
            disabled={
              !email.trim() ||
              !password ||
              (captchaRequired &&
                !captcha)
            }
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
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            Two-factor authentication is enabled. Enter the
            6-digit code from your authenticator app.
          </div>

          <Input
            id="otp"
            label="Authentication code"
            value={otp}
            onChange={(event) => {
              setOtp(
                event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 6)
              );
            }}
            inputMode="numeric"
            maxLength={6}
            autoComplete="one-time-code"
          />

          {error && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-emerald-600 underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            className="w-full"
            loading={loading}
            disabled={
              !/^\d{6}$/.test(otp)
            }
            onClick={submitOtp}
          >
            Verify
          </Button>

          <button
            type="button"
            onClick={() => {
              setMfaToken(null);
              setOtp("");
              setError("");
            }}
            className="w-full text-center text-sm text-neutral-500 hover:text-neutral-700"
          >
            Back to login
          </button>
        </div>
      )}
    </div>
  );
}
