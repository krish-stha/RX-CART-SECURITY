"use client";

import {
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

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

export default function RegisterPage() {
  const router = useRouter();

  const [
    name,
    setName,
  ] = useState("");

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    password,
    setPassword,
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

  const allValid =
    rules.every(
      (rule) =>
        rule.test(password)
    );

  const formValid =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    allValid;

  const submit =
    async (): Promise<void> => {
      setError("");

      if (
        name.trim().length < 2
      ) {
        setError(
          "Enter your full name."
        );

        return;
      }

      if (!email.trim()) {
        setError(
          "Enter your email address."
        );

        return;
      }

      if (!allValid) {
        setError(
          "Your password does not meet all requirements."
        );

        return;
      }

      setLoading(true);

      try {
        await api(
          "/auth/register",
          {
            method: "POST",

            body: {
              name: name.trim(),

              email:
                email
                  .trim()
                  .toLowerCase(),

              password,
            },
          }
        );

        setSuccess(true);

        window.setTimeout(
          () => {
            router.push(
              "/login"
            );
          },
          2000
        );
      } catch (
        requestError
      ) {
        setError(
          requestError instanceof
            ApiError
            ? requestError.message
            : "Registration failed"
        );
      } finally {
        setLoading(false);
      }
    };

  if (success) {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <svg
            className="h-8 w-8 text-emerald-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>

        <h1 className="mt-4 text-xl font-semibold text-neutral-900">
          Account created successfully!
        </h1>

        <p className="mt-2 text-sm text-neutral-500">
          Redirecting you to the sign-in page…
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
      <h1 className="text-2xl font-semibold tracking-tight">
        Create account
      </h1>

      <div className="mt-8 space-y-4">
        <Input
          id="name"
          label="Full name"
          value={name}
          onChange={(
            event
          ) => {
            setName(
              event.target.value
            );
          }}
          autoComplete="name"
          required
        />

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

        <Input
          id="password"
          label="Password"
          type="password"
          value={password}
          onChange={(
            event
          ) => {
            setPassword(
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
                rule.test(password);

              return (
                <li
                  key={
                    rule.label
                  }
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
                      ? "✓"
                      : ""}
                  </span>

                  <span
                    className={
                      valid
                        ? "text-neutral-700"
                        : "text-neutral-400"
                    }
                  >
                    {
                      rule.label
                    }
                  </span>
                </li>
              );
            }
          )}
        </ul>

        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <Button
          className="w-full"
          loading={loading}
          disabled={
            !formValid ||
            loading
          }
          onClick={() => {
            void submit();
          }}
        >
          Create account
        </Button>

        <p className="text-center text-sm text-neutral-500">
          Already have an
          account?{" "}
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