"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { API_URL } from "@/lib/api";

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("CUSTOMER");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "We couldn't create your account. Please try again.");
        return;
      }

      setSuccess("Your account is ready. Sign in to get started.");

      setName("");
      setEmail("");
      setPassword("");
      setRole("CUSTOMER");
    } catch {
      setError("We couldn't reach BookEase. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      description="Join BookEase to book trusted services or grow your business as a provider."
      footer={
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:text-primary-hover"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSignup} className="space-y-5">
        <Field label="Full name" htmlFor="name" required>
          <Input
            id="name"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
          />
        </Field>

        <Field label="Email address" htmlFor="email" required>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </Field>

        <Field
          label="I want to join as"
          htmlFor="role"
          hint={
            role === "PROVIDER"
              ? "List your services and manage bookings from a provider workspace."
              : "Discover services and book appointments with trusted providers."
          }
          required
        >
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
            className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-input bg-surface px-3.5 text-sm text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            <option value="CUSTOMER">Customer — book services</option>
            <option value="PROVIDER">Service provider — offer services</option>
          </select>
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          hint="Use at least 8 characters."
          required
        >
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              autoComplete="new-password"
              required
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </Field>

        {error && <Alert variant="error" role="alert">{error}</Alert>}

        {success && (
          <Alert
            variant="success"
            role="status"
            title="Account created"
            action={
              <Link
                href="/login"
                className="whitespace-nowrap text-sm font-semibold text-primary hover:text-primary-hover"
              >
                Sign in
              </Link>
            }
          >
            {success}
          </Alert>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}
