"use client";

import {
  useState,
} from "react";

import Link from "next/link";

import {
  api,
  ApiError,
} from "@/lib/api";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

export default function ForgotPasswordPage() {
  const [
    email,
    setEmail,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    submitted,
    setSubmitted,
  ] = useState(false);

  const submit =
    async (): Promise<void> => {
      setError("");

      if (!email.trim()) {
        setError(
          "Enter your email address."
        );

        return;
      }

      setLoading(true);

      try {
        await api(
          "/auth/forgot-password",
          {
            method: "POST",

            body: {
              email:
                email
                  .trim()
                  .toLowerCase(),
            },
          }
        );

        setSubmitted(true);
      } catch (requestError) {
        setError(
          requestError instanceof
            ApiError
            ? requestError.message
            : "Unable to process the request"
        );
      } finally {
        setLoading(false);
      }
    };

  if (submitted) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
          âœ“
        </div>

        <h1 className="mt-4 text-xl font-semibold text-neutral-900">
          Check your email
        </h1>

        <p className="mt-2 text-sm leading-6 text-neutral-500">
          If an account exists for that email, a password reset link has been sent. The link expires in 15 minutes.
        </p>

        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-medium text-emerald-600 underline-offset-4 hover:underline"
        >
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">
        Forgot password
      </h1>

      <p className="mt-2 text-sm leading-6 text-neutral-500">
        Enter your account email. We will send a secure, single-use reset link.
      </p>

      <div className="mt-8 space-y-4">
        <Input
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(
            event
          ) => {
            setEmail(
              event.target.value
            );
          }}
          autoComplete="email"
          required
        />

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <Button
          className="w-full"
          loading={loading}
          disabled={
            !email.trim() ||
            loading
          }
          onClick={() => {
            void submit();
          }}
        >
          Send reset link
        </Button>

        <p className="text-center text-sm text-neutral-500">
          Remembered your password?{" "}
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
