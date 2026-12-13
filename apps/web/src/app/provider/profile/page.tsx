"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Mail, Phone, ShieldCheck } from "lucide-react";
import {
  DashboardShell,
  providerNav,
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
import { Skeleton } from "@/components/ui/skeleton";
import { API_URL, clearAuth, formatDate, initials } from "@/lib/api";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  createdAt: string;
};

export default function ProviderProfilePage() {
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
        const response = await fetch(`${API_URL}/api/provider/profile`, {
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
      const response = await fetch(`${API_URL}/api/provider/profile`, {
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

  if (loading) {
    return (
      <DashboardShell role="PROVIDER" navItems={providerNav}>
        <Skeleton className="h-8 w-48" />
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full md:col-span-2" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell role="PROVIDER" navItems={providerNav}>
      <PageHeader
        eyebrow="Provider workspace"
        title="Profile"
        description="Manage your provider account and contact information."
      />

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <Card className="h-fit">
          <CardContent className="p-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-xl font-semibold text-primary-soft-foreground">
              {initials(user?.name)}
            </div>

            <h2 className="mt-4 text-lg font-semibold text-foreground">
              {user?.name}
            </h2>

            <p className="mt-1 flex items-center gap-2 break-all text-sm text-muted-foreground">
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              {user?.email}
            </p>

            <div className="mt-4">
              <Badge variant="primary">
                {user?.role === "PROVIDER" ? "Service provider" : user?.role}
              </Badge>
            </div>

            <div className="mt-6 flex items-center gap-2 border-t border-border pt-5 text-sm text-muted-foreground">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Member since{" "}
              {user?.createdAt ? formatDate(user.createdAt) : "—"}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Business details</CardTitle>
            <p className="text-sm text-muted-foreground">
              Keep your name and contact number up to date so customers can
              reach you.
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
                hint="Your email is used to sign in and can't be changed here."
              >
                <Input
                  id="email"
                  type="email"
                  value={user?.email || ""}
                  disabled
                  readOnly
                />
              </Field>

              <Field label="Phone number" htmlFor="phone">
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={20}
                    className="pl-9"
                    placeholder="Enter your phone number"
                  />
                </div>
              </Field>

              <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-muted p-4 text-sm text-muted-foreground">
                <ShieldCheck
                  className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <p>
                  Your account is protected by BookEase. Contact support if you
                  need to change the email address linked to your provider
                  account.
                </p>
              </div>

              {error && <Alert variant="error">{error}</Alert>}
              {success && <Alert variant="success">{success}</Alert>}

              <div className="flex justify-end">
                <Button type="submit" loading={saving}>
                  {saving ? "Saving changes…" : "Save changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
