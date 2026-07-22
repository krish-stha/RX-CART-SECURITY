"use client";
import BackButton from "@/components/BackButton";
import { useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";

function SecuritySettings() {
  const { user, refresh } = useAuth();

  const [setup, setSetup] = useState<{
    qrCodeDataUrl: string;
    manualEntryKey: string;
  } | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);

  const [disableForm, setDisableForm] = useState({ password: "", code: "" });
  const [showDisable, setShowDisable] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const startSetup = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api<{ qrCodeDataUrl: string; manualEntryKey: string }>(
        "/mfa/setup",
        { method: "POST" }
      );
      setSetup(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const confirmSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api<{ backupCodes: string[] }>("/mfa/verify-setup", {
        method: "POST",
        body: { code: verifyCode.trim() },
      });
      setBackupCodes(data.backupCodes);
      setSetup(null);
      setVerifyCode("");
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const disable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/mfa/disable", { method: "POST", body: disableForm });
      setShowDisable(false);
      setDisableForm({ password: "", code: "" });
      setBackupCodes(null);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
        <BackButton />
      <h1 className="text-2xl font-semibold tracking-tight">Security</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Protect your account and medical documents.
      </p>

      <div className="mt-8 rounded-xl border border-neutral-200 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-medium">Two-factor authentication</h2>
              {user?.mfaEnabled ? (
                <Badge tone="dark">Enabled</Badge>
              ) : (
                <Badge tone="outline">Off</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-neutral-500">
              A 6-digit code from your phone is required at every sign-in.
            </p>
          </div>

          {!user?.mfaEnabled && !setup && (
            <Button onClick={startSetup} loading={loading}>
              Enable
            </Button>
          )}
          {user?.mfaEnabled && !showDisable && (
            <Button variant="outline" onClick={() => setShowDisable(true)}>
              Disable
            </Button>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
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
                  src={setup.qrCodeDataUrl}
                  alt="MFA QR code"
                  className="mt-3 h-44 w-44 rounded-lg border border-neutral-200"
                />
                <p className="mt-3 text-xs text-neutral-500">
                  Can&apos;t scan? Enter this key manually:
                </p>
                <code className="mt-1 block w-fit rounded bg-neutral-100 px-2 py-1 text-xs tracking-wider">
                  {setup.manualEntryKey}
                </code>
              </li>
              <li>
                <p className="text-sm font-medium">
                  2. Enter the code shown in the app
                </p>
                <form onSubmit={confirmSetup} className="mt-3 flex gap-2">
                  <Input
                    id="verify"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="123456"
                    className="w-36"
                    autoComplete="one-time-code"
                    required
                  />
                  <Button type="submit" loading={loading}>
                    Verify &amp; enable
                  </Button>
                </form>
              </li>
            </ol>
          </div>
        )}

        {backupCodes && (
          <div className="mt-6 border-t border-neutral-100 pt-6">
            <p className="text-sm font-medium">Backup codes</p>
            <p className="mt-1 text-sm text-neutral-500">
              Each works once if you lose your phone. Save them now , they will
              not be shown again.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {backupCodes.map((c) => (
                <code
                  key={c}
                  className="rounded bg-neutral-100 px-2 py-1.5 text-center text-xs tracking-wider"
                >
                  {c}
                </code>
              ))}
            </div>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() =>
                navigator.clipboard.writeText(backupCodes.join("\n"))
              }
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
              Confirm your password and a current code to turn off two-factor
              authentication.
            </p>
            <Input
              id="dpass"
              label="Password"
              type="password"
              value={disableForm.password}
              onChange={(e) =>
                setDisableForm({ ...disableForm, password: e.target.value })
              }
              autoComplete="current-password"
              required
            />
            <Input
              id="dcode"
              label="Authenticator code"
              value={disableForm.code}
              onChange={(e) =>
                setDisableForm({ ...disableForm, code: e.target.value })
              }
              placeholder="123456"
              required
            />
            <div className="flex gap-2">
              <Button type="submit" variant="danger" loading={loading}>
                Disable MFA
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowDisable(false)}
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