"use client";

import {
  useState,
  type FormEvent,
} from "react";

import {
  useRouter,
} from "next/navigation";

import BackButton from "@/components/BackButton";
import RequireAuth from "@/components/RequireAuth";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  api,
  ApiError,
} from "@/lib/api";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const initialPasswordForm: PasswordForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const passwordRules = [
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
      "One uppercase letter",

    test: (
      password: string
    ): boolean =>
      /[A-Z]/.test(password),
  },

  {
    label:
      "One lowercase letter",

    test: (
      password: string
    ): boolean =>
      /[a-z]/.test(password),
  },

  {
    label: "One number",

    test: (
      password: string
    ): boolean =>
      /[0-9]/.test(password),
  },

  {
    label:
      "One special character",

    test: (
      password: string
    ): boolean =>
      /[^A-Za-z0-9]/.test(
        password
      ),
  },

  {
    label: "No spaces",

    test: (
      password: string
    ): boolean =>
      !/\s/.test(password),
  },
];

function SecuritySettings() {
  const router = useRouter();

  const {
    user,
    refresh,
  } = useAuth();

  const [
    passwordForm,
    setPasswordForm,
  ] =
    useState<PasswordForm>(
      initialPasswordForm
    );

  const [
    passwordError,
    setPasswordError,
  ] = useState("");

  const [
    passwordSuccess,
    setPasswordSuccess,
  ] = useState("");

  const [
    passwordLoading,
    setPasswordLoading,
  ] = useState(false);

  const [
    setup,
    setSetup,
  ] = useState<{
    qrCodeDataUrl: string;
    manualEntryKey: string;
  } | null>(null);

  const [
    verifyCode,
    setVerifyCode,
  ] = useState("");

  const [
    backupCodes,
    setBackupCodes,
  ] =
    useState<string[] | null>(
      null
    );

  const [
    disableForm,
    setDisableForm,
  ] = useState({
    password: "",
    code: "",
  });

  const [
    showDisable,
    setShowDisable,
  ] = useState(false);

  const [
    mfaError,
    setMfaError,
  ] = useState("");

  const [
    mfaLoading,
    setMfaLoading,
  ] = useState(false);

  const passwordIsValid =
    passwordRules.every(
      (rule) =>
        rule.test(
          passwordForm.newPassword
        )
    );

  const passwordsMatch =
    passwordForm.newPassword.length >
      0 &&
    passwordForm.newPassword ===
      passwordForm.confirmPassword;

  const changePassword = async (
    event: FormEvent
  ): Promise<void> => {
    event.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (
      !passwordForm.currentPassword
    ) {
      setPasswordError(
        "Enter your current password."
      );

      return;
    }

    if (!passwordIsValid) {
      setPasswordError(
        "Your new password does not meet every requirement."
      );

      return;
    }

    if (!passwordsMatch) {
      setPasswordError(
        "New password and confirmation do not match."
      );

      return;
    }

    if (
      passwordForm.currentPassword ===
      passwordForm.newPassword
    ) {
      setPasswordError(
        "Your new password must be different from your current password."
      );

      return;
    }

    setPasswordLoading(true);

    try {
      await api<{
        signedOut: boolean;
      }>(
        "/users/me/password",
        {
          method: "PATCH",

          body: passwordForm,
        }
      );

      setPasswordForm(
        initialPasswordForm
      );

      setPasswordSuccess(
        "Password changed. Redirecting to sign in..."
      );

      /*
       * The backend revoked every session and cleared authentication cookies.
       */
      window.setTimeout(() => {
        router.replace("/login");
        router.refresh();
      }, 1200);
    } catch (requestError) {
      setPasswordError(
        requestError instanceof
          ApiError
          ? requestError.message
          : "Could not change password"
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const startSetup =
    async (): Promise<void> => {
      setMfaError("");
      setMfaLoading(true);

      try {
        const data = await api<{
          qrCodeDataUrl: string;
          manualEntryKey: string;
        }>("/mfa/setup", {
          method: "POST",
        });

        setSetup(data);
      } catch (requestError) {
        setMfaError(
          requestError instanceof
            ApiError
            ? requestError.message
            : "Something went wrong"
        );
      } finally {
        setMfaLoading(false);
      }
    };

  const confirmSetup = async (
    event: FormEvent
  ): Promise<void> => {
    event.preventDefault();

    setMfaError("");
    setMfaLoading(true);

    try {
      const data = await api<{
        backupCodes: string[];
      }>(
        "/mfa/verify-setup",
        {
          method: "POST",

          body: {
            code:
              verifyCode.trim(),
          },
        }
      );

      setBackupCodes(
        data.backupCodes
      );

      setSetup(null);
      setVerifyCode("");

      await refresh();
    } catch (requestError) {
      setMfaError(
        requestError instanceof
          ApiError
          ? requestError.message
          : "Something went wrong"
      );
    } finally {
      setMfaLoading(false);
    }
  };

  const disable = async (
    event: FormEvent
  ): Promise<void> => {
    event.preventDefault();

    setMfaError("");
    setMfaLoading(true);

    try {
      await api(
        "/mfa/disable",
        {
          method: "POST",
          body: disableForm,
        }
      );

      setShowDisable(false);

      setDisableForm({
        password: "",
        code: "",
      });

      setBackupCodes(null);

      await refresh();
    } catch (requestError) {
      setMfaError(
        requestError instanceof
          ApiError
          ? requestError.message
          : "Something went wrong"
      );
    } finally {
      setMfaLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <BackButton />

      <h1 className="text-2xl font-semibold tracking-tight">
        Security
      </h1>

      <p className="mt-1 text-sm text-neutral-500">
        Protect your account and medical documents.
      </p>

      {user?.passwordExpired && (
        <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="font-medium text-amber-900">
            Your password has expired
          </p>

          <p className="mt-1 text-sm text-amber-800">
            Change your password now to restore access to the rest of RxCart.
            You will be signed out from every device after the change.
          </p>
        </div>
      )}

      <form
        onSubmit={changePassword}
        className="mt-8 rounded-xl border border-neutral-200 p-6"
      >
        <h2 className="font-medium">
          Change password
        </h2>

        <p className="mt-1 text-sm text-neutral-500">
          Changing your password signs you out from every device.
          Previous passwords cannot be reused.
        </p>

        <div className="mt-5 space-y-4">
          <Input
            id="current-password"
            label="Current password"
            type="password"
            value={
              passwordForm.currentPassword
            }
            onChange={(event) => {
              setPasswordForm({
                ...passwordForm,

                currentPassword:
                  event.target.value,
              });
            }}
            autoComplete="current-password"
            required
          />

          <Input
            id="new-password"
            label="New password"
            type="password"
            value={
              passwordForm.newPassword
            }
            onChange={(event) => {
              setPasswordForm({
                ...passwordForm,

                newPassword:
                  event.target.value,
              });
            }}
            autoComplete="new-password"
            required
          />

          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {passwordRules.map(
              (rule) => {
                const valid =
                  rule.test(
                    passwordForm.newPassword
                  );

                return (
                  <p
                    key={rule.label}
                    className={`flex items-center gap-2 text-xs ${
                      valid
                        ? "text-emerald-700"
                        : "text-neutral-500"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                        valid
                          ? "bg-emerald-100"
                          : "border border-neutral-300"
                      }`}
                    >
                      {valid
                        ? "✓"
                        : ""}
                    </span>

                    {rule.label}
                  </p>
                );
              }
            )}
          </div>

          <Input
            id="confirm-password"
            label="Confirm new password"
            type="password"
            value={
              passwordForm.confirmPassword
            }
            onChange={(event) => {
              setPasswordForm({
                ...passwordForm,

                confirmPassword:
                  event.target.value,
              });
            }}
            error={
              passwordForm.confirmPassword &&
              !passwordsMatch
                ? "Passwords do not match"
                : undefined
            }
            autoComplete="new-password"
            required
          />

          {passwordError && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {passwordError}
            </p>
          )}

          {passwordSuccess && (
            <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {passwordSuccess}
            </p>
          )}

          <Button
            type="submit"
            loading={passwordLoading}
            disabled={
              !passwordForm.currentPassword ||
              !passwordIsValid ||
              !passwordsMatch
            }
          >
            Change password
          </Button>
        </div>
      </form>

      <div className="mt-6 rounded-xl border border-neutral-200 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-medium">
                Two-factor authentication
              </h2>

              {user?.mfaEnabled ? (
                <Badge tone="dark">
                  Enabled
                </Badge>
              ) : (
                <Badge tone="outline">
                  Off
                </Badge>
              )}
            </div>

            <p className="mt-1 text-sm text-neutral-500">
              A 6-digit code from your phone is required at every sign-in.
            </p>
          </div>

          {!user?.mfaEnabled &&
            !setup && (
              <Button
                onClick={
                  startSetup
                }
                loading={
                  mfaLoading
                }
              >
                Enable
              </Button>
            )}

          {user?.mfaEnabled &&
            !showDisable && (
              <Button
                variant="outline"
                onClick={() =>
                  setShowDisable(
                    true
                  )
                }
              >
                Disable
              </Button>
            )}
        </div>

        {mfaError && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {mfaError}
          </p>
        )}

        {setup && (
          <div className="mt-6 border-t border-neutral-100 pt-6">
            <ol className="space-y-6">
              <li>
                <p className="text-sm font-medium">
                  1. Scan with your authenticator app
                </p>

                <img
                  src={
                    setup.qrCodeDataUrl
                  }
                  alt="MFA QR code"
                  className="mt-3 h-44 w-44 rounded-lg border border-neutral-200"
                />

                <p className="mt-3 text-xs text-neutral-500">
                  Can&apos;t scan? Enter this key manually:
                </p>

                <code className="mt-1 block w-fit rounded bg-neutral-100 px-2 py-1 text-xs tracking-wider">
                  {
                    setup.manualEntryKey
                  }
                </code>
              </li>

              <li>
                <p className="text-sm font-medium">
                  2. Enter the code shown in the app
                </p>

                <form
                  onSubmit={
                    confirmSetup
                  }
                  className="mt-3 flex gap-2"
                >
                  <Input
                    id="verify"
                    value={
                      verifyCode
                    }
                    onChange={(
                      event
                    ) => {
                      setVerifyCode(
                        event.target.value
                          .replace(
                            /\D/g,
                            ""
                          )
                          .slice(
                            0,
                            6
                          )
                      );
                    }}
                    placeholder="123456"
                    className="w-36"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                  />

                  <Button
                    type="submit"
                    loading={
                      mfaLoading
                    }
                  >
                    Verify &amp; enable
                  </Button>
                </form>
              </li>
            </ol>
          </div>
        )}

        {backupCodes && (
          <div className="mt-6 border-t border-neutral-100 pt-6">
            <p className="text-sm font-medium">
              Backup codes
            </p>

            <p className="mt-1 text-sm text-neutral-500">
              Each code works once if you lose your phone. Save them now;
              they will not be shown again.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {backupCodes.map(
                (code) => (
                  <code
                    key={code}
                    className="rounded bg-neutral-100 px-2 py-1.5 text-center text-xs tracking-wider"
                  >
                    {code}
                  </code>
                )
              )}
            </div>

            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                void navigator.clipboard.writeText(
                  backupCodes.join(
                    "\n"
                  )
                );
              }}
            >
              Copy all
            </Button>
          </div>
        )}

        {showDisable && (
          <form
            onSubmit={disable}
            className="mt-6 space-y-4 border-t border-neutral-100 pt-6"
          >
            <p className="text-sm text-neutral-600">
              Confirm your password and a current code to turn off
              two-factor authentication.
            </p>

            <Input
              id="disable-password"
              label="Password"
              type="password"
              value={
                disableForm.password
              }
              onChange={(event) => {
                setDisableForm({
                  ...disableForm,

                  password:
                    event.target.value,
                });
              }}
              autoComplete="current-password"
              required
            />

            <Input
              id="disable-code"
              label="Authenticator code"
              value={
                disableForm.code
              }
              onChange={(event) => {
                setDisableForm({
                  ...disableForm,

                  code:
                    event.target.value
                      .replace(
                        /\D/g,
                        ""
                      )
                      .slice(
                        0,
                        6
                      ),
                });
              }}
              placeholder="123456"
              inputMode="numeric"
              maxLength={6}
              required
            />

            <div className="flex gap-2">
              <Button
                type="submit"
                variant="danger"
                loading={
                  mfaLoading
                }
              >
                Disable MFA
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setShowDisable(
                    false
                  );

                  setMfaError("");
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function SecurityPage() {
  return (
    <RequireAuth>
      <SecuritySettings />
    </RequireAuth>
  );
}