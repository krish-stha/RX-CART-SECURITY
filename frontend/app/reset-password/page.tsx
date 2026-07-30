"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  api,
  ApiError,
} from "@/lib/api";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

const rules = [
  {
    label:
      "At least 12 characters",
    test: (
      password: string
    ): boolean =>
      password.length >= 12,
  },

  {
    label:
      "An uppercase letter",
    test: (
      password: string
    ): boolean =>
      /[A-Z]/.test(password),
  },

  {
    label:
      "A lowercase letter",
    test: (
      password: string
    ): boolean =>
      /[a-z]/.test(password),
  },

  {
    label:
      "A number",
    test: (
      password: string
    ): boolean =>
      /[0-9]/.test(password),
  },

  {
    label:
      "A special character",
    test: (
      password: string
    ): boolean =>
      /[^A-Za-z0-9]/.test(password),
  },

  {
    label:
      "No spaces",
    test: (
      password: string
    ): boolean =>
      !/\s/.test(password),
  },
];

export default function ResetPasswordPage() {
  const [
    token,
    setToken,
  ] = useState("");

  const [
    newPassword,
    setNewPassword,
  ] = useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] = useState("");

  const [
    error,
    setError,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    success,
    setSuccess,
  ] = useState(false);

  useEffect(() => {
    const searchParams =
      new URLSearchParams(
        window.location.search
      );

    setToken(
      searchParams.get("token") ?? ""
    );
  }, []);

  const allValid =
    rules.every(
      (rule) =>
        rule.test(newPassword)
    );

  const passwordsMatch =
    newPassword.length > 0 &&
    newPassword ===
      confirmPassword;

  const tokenValid =
    /^[a-f0-9]{64}$/i.test(
      token
    );

  const submit =
    async (): Promise<void> => {
      setError("");

      if (!tokenValid) {
        setError(
          "The password reset link is invalid."
        );

        return;
      }

      if (!allValid) {
        setError(
          "Your new password does not meet all requirements."
        );

        return;
      }

      if (!passwordsMatch) {
        setError(
          "The passwords do not match."
        );

        return;
      }

      setLoading(true);

      try {
        await api(
          "/auth/reset-password",
          {
            method: "POST",

            body: {
              token,
              newPassword,
              confirmPassword,
            },
          }
        );

        setSuccess(true);
      } catch (requestError) {
        setError(
          requestError instanceof
            ApiError
            ? requestError.message
            : "Password reset failed"
        );
      } finally {
        setLoading(false);
      }
    };

  if (success) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
          âœ“
        </div>

        <h1 className="mt-4 text-xl font-semibold text-neutral-900">
          Password reset successfully
        </h1>

        <p className="mt-2 text-sm leading-6 text-neutral-500">
          All existing sessions were revoked. Sign in again using your new password.
        </p>

        <Link
          href="/login"
          className="mt-6 inline-block rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-400"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (
    token.length > 0 &&
    !tokenValid
  ) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-neutral-900">
          Invalid reset link
        </h1>

        <p className="mt-2 text-sm leading-6 text-neutral-500">
          This password reset link is incomplete or invalid.
        </p>

        <Link
          href="/forgot-password"
          className="mt-6 inline-block text-sm font-medium text-emerald-600 underline-offset-4 hover:underline"
        >
          Request another link
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">
        Reset password
      </h1>

      <p className="mt-2 text-sm leading-6 text-neutral-500">
        Create a strong password that you have not used recently.
      </p>

      <div className="mt-8 space-y-4">
        <Input
          id="newPassword"
          label="New password"
          type="password"
          value={newPassword}
          onChange={(
            event
          ) => {
            setNewPassword(
              event.target.value
            );
          }}
          autoComplete="new-password"
          required
        />

        <ul className="space-y-1.5">
          {rules.map(
            (rule) => {
              const valid =
                rule.test(
                  newPassword
                );

              return (
                <li
                  key={rule.label}
                  className="flex items-center gap-2 text-xs"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors ${
                      valid
                        ? "bg-emerald-500 text-white"
                        : "border border-neutral-300"
                    }`}
                  >
                    {valid
                      ? "âœ“"
                      : ""}
                  </span>

                  <span
                    className={
                      valid
                        ? "text-neutral-700"
                        : "text-neutral-400"
                    }
                  >
                    {rule.label}
                  </span>
                </li>
              );
            }
          )}
        </ul>

        <Input
          id="confirmPassword"
          label="Confirm new password"
          type="password"
          value={confirmPassword}
          onChange={(
            event
          ) => {
            setConfirmPassword(
              event.target.value
            );
          }}
          error={
            confirmPassword &&
            !passwordsMatch
              ? "Passwords do not match"
              : undefined
          }
          autoComplete="new-password"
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
            !tokenValid ||
            !allValid ||
            !passwordsMatch ||
            loading
          }
          onClick={() => {
            void submit();
          }}
        >
          Reset password
        </Button>

        <p className="text-center text-sm text-neutral-500">
          <Link
            href="/forgot-password"
            className="font-medium text-emerald-600 underline-offset-4 hover:underline"
          >
            Request another link
          </Link>
        </p>
      </div>
    </div>
  );
}
