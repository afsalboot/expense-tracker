"use client";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Mail, Wallet } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";

const ForgotPasswordPage = () => {
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handlesubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);

    if(error) {
        setError(error.message)
        return
    }

    setMessage(
        "If an account exists for this email, a password reset link will be sent"
    )
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-sm">
            {/* Logo */}
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-xl bg-primary p-3 text-primary-foreground">
                <Wallet size={24}/>
              </div>

              <span className="text-lg font-bold tracking-tight">
                SpendWise
              </span>
            </div>

            {/* Icon */}
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-foreground">
              <Mail size={22}/>
            </div>

            {/* Heading */}
            <h1 className="text-2xl font-bold tracking-tight">
              Forgot password?
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              No worries! Enter your registered email address and we&apos;ll send you a link to reset your password.
            </p>

            {/* Form */}
            <form onSubmit={handlesubmit} className="mt-8 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Email address
                </label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"/>
              </div>
              {/* Error */}
              {error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              {/* Success */}
              {message && (
                <div className="rounded-lg border border-border bg-muted p-3 text-sm text-foreground">
                  {message}
                </div>
              )}
              {/* Submit */}
              <button type="submit" disabled={loading} className="w-full rounded-lg bg-primary py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                {loading ? "Sending..." : "Send reset link"}
              </button>
            </form>
            <Link href='/login' className="mt-7 flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft size={16}/>
            Back to login
            </Link>

            {/* Footer */}
            <p className="mt-8 text-center text-xs text-muted-foreground">
              © 2026 SpendWise. All rights reserved.
            </p>
        </div>
    </main>
  )
};

export default ForgotPasswordPage;
