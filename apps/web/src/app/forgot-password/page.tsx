"use client";

import Link from "next/link";
import { useState } from "react";
import { MailQuestion } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <AuthShell
      title="Reset your password"
      description="Enter the email address linked to your BookEase account and we'll take it from there."
      footer={
        <p className="text-center text-sm text-muted-foreground">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:text-primary-hover"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      {submitted ? (
        <div className="space-y-5">
          <Alert variant="info" role="status" title="Request received">
            Password reset by email is not available yet. If you are locked out
            of your account, please contact your BookEase administrator to
            restore access.
          </Alert>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full"
            onClick={() => setSubmitted(false)}
          >
            Use a different email
          </Button>
        </div>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
        >
          <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted px-4 py-3">
            <MailQuestion
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="text-sm text-muted-foreground">
              We&apos;ll use this address to identify your account.
            </p>
          </div>

          <Field label="Email address" htmlFor="email" required>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </Field>

          <Button type="submit" size="lg" className="w-full">
            Submit request
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
