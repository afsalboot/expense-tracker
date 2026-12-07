"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

const DEFAULTS = {
  authentication_failed: "We couldn't sign you in from that link.",
  verification_failed: "That verification link is invalid or has expired.",
};

/** Shows ?error / ?error_description passed back from the auth email handlers. */
export function AuthErrorNotice() {
  const params = useSearchParams();
  const error = params.get("error");
  if (!error) return null;

  const description = params.get("error_description");
  return (
    <div role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
      <p className="font-medium">{DEFAULTS[error] ?? "Something went wrong with that link."}</p>
      {description && <p className="mt-1">{description}</p>}
      <p className="mt-2">
        Reset links can be used once and expire after a while.{" "}
        <Link href="/forgot-password" className="font-semibold underline underline-offset-4">
          Request a new one
        </Link>
        .
      </p>
    </div>
  );
}
