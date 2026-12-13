"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Mail, Phone, ShieldCheck } from "lucide-react";
import {
  DashboardShell,
  customerNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { API_URL, clearAuth, formatDate, initials } from "@/lib/api";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  createdAt: string;
};

export default function CustomerProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/customer/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.status === 401) {
          clearAuth();
          router.push("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile.");
        }

        setUser(data.user);
        setName(data.user.name);
        setPhone(data.user.phone || "");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (phone.trim() && !/^[0-9+\-\s()]{7,20}$/.test(phone.trim())) {
      setError("Please enter a valid phone number.");
      return;
    }

    const token = localStorage.getItem("bookease_token");

    if (!token) {
      router.push("/login");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/customer/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed.");
      }

      setUser(data.user);
      setName(data.user.name);
      setPhone(data.user.phone || "");
      setSuccess("Your profile has been updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell role="CUSTOMER" navItems={customerNav}>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Manage your personal information and account details."
      />

      {loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="h-14 w-14 animate-pulse rounded-full bg-surface-subtle" />
              <div className="h-5 w-32 animate-pulse rounded bg-surface-subtle" />
              <div className="h-4 w-40 animate-pulse rounded bg-surface-subtle" />
            </CardContent>
          </Card>
          <Card className="md:col-span-2">
            <CardContent className="space-y-4 p-6">
              <div className="h-11 w-full animate-pulse rounded bg-surface-subtle" />
              <div className="h-11 w-full animate-pulse rounded bg-surface-subtle" />
              <div className="h-11 w-full animate-pulse rounded bg-surface-subtle" />
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <Card className="h-fit">
            <CardContent className="p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-lg font-semibold text-primary-soft-foreground">
                {initials(user?.name || name)}
              </div>

              <h2 className="mt-4 text-lg font-semibold text-foreground">
                {user?.name}
              </h2>

              <p className="mt-1 flex items-center gap-1.5 break-all text-sm text-muted-foreground">
                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {user?.email}
              </p>

              <div className="mt-3">
                <Badge variant="primary" className="capitalize">
                  {(user?.role || "").toLowerCase()}
                </Badge>
              </div>

              <div className="mt-6 border-t border-border pt-5">
                <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  Member since
                </p>
                <p className="mt-1.5 text-sm font-medium text-foreground">
                  {user?.createdAt ? formatDate(user.createdAt) : "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Personal information</CardTitle>
              <p className="text-sm text-muted-foreground">
                Update your display name and contact number.
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <Field label="Full name" htmlFor="name" required>
                  <Input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={100}
                    required
                    placeholder="Enter your full name"
                  />
                </Field>

                <Field
                  label="Email address"
                  htmlFor="email"
                  hint="Email addresses cannot be changed here."
                >
                  <Input
                    id="email"
                    type="email"
                    value={user?.email || ""}
                    disabled
                  />
                </Field>

                <Field label="Phone number" htmlFor="phone">
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={20}
                      placeholder="Enter your phone number"
                      className="pl-10"
                    />
                  </div>
                </Field>

                <div className="rounded-lg border border-border bg-surface-muted p-4">
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                    Account security
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your email is used to sign in and is kept secure. Contact support
                    if you need to change it.
                  </p>
                </div>

                {error && <Alert variant="error">{error}</Alert>}
                {success && <Alert variant="success">{success}</Alert>}

                <Button type="submit" loading={saving}>
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
