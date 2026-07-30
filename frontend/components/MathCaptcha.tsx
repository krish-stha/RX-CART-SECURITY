"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  api,
  ApiError,
} from "@/lib/api";

export interface MathCaptchaValue {
  challengeId: string;
  answer: string;
}

interface CaptchaChallenge {
  challengeId: string;
  question: string;
  expiresInSeconds: number;
}

interface MathCaptchaProps {
  onChange: (
    value: MathCaptchaValue | null
  ) => void;

  refreshKey?: number;
}

export default function MathCaptcha({
  onChange,
  refreshKey = 0,
}: MathCaptchaProps) {
  const [
    challenge,
    setChallenge,
  ] =
    useState<CaptchaChallenge | null>(
      null
    );

  const [
    answer,
    setAnswer,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const loadChallenge =
    async (): Promise<void> => {
      setLoading(true);
      setError("");
      setAnswer("");
      setChallenge(null);
      onChange(null);

      try {
        const result =
          await api<CaptchaChallenge>(
            "/auth/captcha"
          );

        setChallenge(result);
      } catch (requestError) {
        setError(
          requestError instanceof
            ApiError
            ? requestError.message
            : "Could not load question"
        );
      } finally {
        setLoading(false);
      }
    };

  useEffect(() => {
    let active = true;

    api<CaptchaChallenge>(
      "/auth/captcha"
    )
      .then((result) => {
        if (!active) {
          return;
        }

        setChallenge(result);
        setLoading(false);
      })
      .catch(
        (requestError: unknown) => {
          if (!active) {
            return;
          }

          setError(
            requestError instanceof
              ApiError
              ? requestError.message
              : "Could not load question"
          );

          setLoading(false);
        }
      );

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const updateAnswer = (
    value: string
  ): void => {
    const cleanedValue = value
      .replace(/\D/g, "")
      .slice(0, 3);

    setAnswer(cleanedValue);

    if (
      challenge &&
      /^\d{1,3}$/.test(
        cleanedValue
      )
    ) {
      onChange({
        challengeId:
          challenge.challengeId,

        answer: cleanedValue,
      });

      return;
    }

    onChange(null);
  };

  if (loading) {
    return (
      <p className="text-xs text-neutral-500">
        Loading security check...
      </p>
    );
  }

  if (
    error ||
    !challenge
  ) {
    return (
      <div className="flex items-center gap-2 text-xs text-red-600">
        <span>
          {error ||
            "Question unavailable"}
        </span>

        <button
          type="button"
          onClick={() => {
            void loadChallenge();
          }}
          className="font-medium underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2">
      <label
        htmlFor="captcha-answer"
        className="shrink-0 text-sm text-neutral-700"
      >
        Security:{" "}
        <span className="font-semibold text-neutral-900">
          {challenge.question} =
        </span>
      </label>

      <input
        id="captcha-answer"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={answer}
        onChange={(event) => {
          updateAnswer(
            event.target.value
          );
        }}
        aria-label="Security answer"
        className="h-8 min-w-0 flex-1 rounded border border-neutral-300 bg-white px-2 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        placeholder="Answer"
        maxLength={3}
      />

      <button
        type="button"
        onClick={() => {
          void loadChallenge();
        }}
        title="Load a new question"
        aria-label="Load a new security question"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-base text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800"
      >
        ↻
      </button>
    </div>
  );
}