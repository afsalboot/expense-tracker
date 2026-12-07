"use client";

import { createClient } from "@/lib/supabase/client";
import { CheckCircle2, LockKeyhole, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

const ResetPasswordPage = () => {
  const supabase = createClient();
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({
      password,
    });

    setLoading(false);

    if (error) {
      // No session means the reset link wasn't verified (expired, already used,
      // or opened in a different browser than the one that requested it).
      setError(
        /session/i.test(error.message)
          ? "Your reset link is invalid or has expired. Please request a new one."
          : error.message
      );
      return;
    }

    setSuccess(true);

    await supabase.auth.signOut();

    setTimeout(() => {
      router.replace("/login");
      router.refresh();
    }, 1500);
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-sm">

        {/* Logo */}
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-xl bg-primary p-3 text-primary-foreground">
            <Wallet size={24} />
          </div>

          <span className="text-lg font-bold tracking-tight">
            SpendWise
          </span>
        </div>

        {/* Icon */}
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-foreground">
          <LockKeyhole size={22} />
        </div>

        {/* Heading */}
        <h1 className="text-2xl font-bold tracking-tight">
          Reset password
        </h1>

        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Choose a new password for your account.
          Make sure it contains at least 8 characters.
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">

          <div>
            <label className="mb-2 block text-sm font-medium">
              New password
            </label>

            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              disabled={success}
              className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Confirm new password
            </label>

            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              disabled={success}
              className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {error}{" "}
              <Link href="/forgot-password" className="font-semibold underline underline-offset-4">
                Request a new link
              </Link>
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted p-3 text-sm text-foreground">
              <CheckCircle2 size={18} className="shrink-0" />

              <p>
                Password updated successfully. Redirecting to login...
              </p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || success}
            className="w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Updating..."
              : success
                ? "Password updated"
                : "Update password"}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-muted-foreground">
          © 2026 SpendWise. All rights reserved.
        </p>
      </div>
    </main>
  );
};

export default ResetPasswordPage;
