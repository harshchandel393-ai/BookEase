"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/layout/auth-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { API_URL } from "@/lib/api";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [userRole, setUserRole] = useState("");

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setUserRole("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "That email and password combination doesn't match our records.");
        return;
      }

      if (!data.token || !data.user) {
        setError("We couldn't complete your sign in. Please try again.");
        return;
      }

      localStorage.setItem("bookease_token", data.token);
      localStorage.setItem("bookease_user", JSON.stringify(data.user));

      setUserRole(data.user.role);
      setSuccess("You're signed in. Continue to your dashboard below.");
      setPassword("");
    } catch {
      setError("We couldn't reach BookEase. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const dashboardUrl =
    userRole === "PROVIDER"
      ? "/provider/dashboard"
      : userRole === "ADMIN"
        ? "/admin/dashboard"
        : "/customer/dashboard";

  const roleLabel =
    userRole === "PROVIDER"
      ? "Service provider"
      : userRole === "ADMIN"
        ? "Administrator"
        : "Customer";

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to manage your bookings and continue where you left off."
      footer={
        <p className="text-center text-sm text-muted-foreground">
          New to BookEase?{" "}
          <Link
            href="/signup"
            className="font-semibold text-primary hover:text-primary-hover"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleLogin} className="space-y-5">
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

        <Field label="Password" htmlFor="password" required>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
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

        <div className="-mt-2 flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary hover:text-primary-hover"
          >
            Forgot password?
          </Link>
        </div>

        {error && <Alert variant="error" role="alert">{error}</Alert>}

        {success && (
          <Alert
            variant="success"
            role="status"
            title={success}
            action={
              <Link
                href={dashboardUrl}
                className="whitespace-nowrap text-sm font-semibold text-primary hover:text-primary-hover"
              >
                Continue
              </Link>
            }
          >
            <p>
              Signed in as <span className="font-medium">{roleLabel}</span>.
            </p>
          </Alert>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}
