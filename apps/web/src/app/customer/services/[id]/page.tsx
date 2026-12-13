"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  BadgeCheck,
  CalendarCheck,
  Clock,
  Compass,
  FileText,
  MapPin,
} from "lucide-react";
import {
  DashboardShell,
  customerNav,
} from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { API_URL, clearAuth, formatCurrency } from "@/lib/api";

type Service = {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: number;
  location: string | null;
  category: {
    id: string;
    name: string;
    description: string | null;
  };
  provider: {
    id: string;
    name: string;
    email: string;
  };
};

export default function ServiceDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const serviceId = params.id as string;

  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadService() {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(
          `${API_URL}/api/customer/services/${serviceId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          },
        );

        const data = await response.json();

        if (response.status === 401) {
          clearAuth();
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load service details.");
        }

        if (active) {
          setService(data.service);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Something went wrong.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (serviceId) {
      loadService();
    }

    return () => {
      active = false;
    };
  }, [serviceId, router]);

  return (
    <DashboardShell role="CUSTOMER" navItems={customerNav}>
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/customer/dashboard" },
          { label: "Services", href: "/customer/services" },
          { label: "Details" },
        ]}
      />

      {loading ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="space-y-4 p-6">
                <div className="h-5 w-24 animate-pulse rounded bg-surface-subtle" />
                <div className="h-8 w-3/4 animate-pulse rounded bg-surface-subtle" />
                <div className="h-4 w-full animate-pulse rounded bg-surface-subtle" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-surface-subtle" />
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="h-4 w-20 animate-pulse rounded bg-surface-subtle" />
              <div className="h-9 w-32 animate-pulse rounded bg-surface-subtle" />
              <div className="h-11 w-full animate-pulse rounded bg-surface-subtle" />
            </CardContent>
          </Card>
        </div>
      ) : error || !service ? (
        <div className="mt-10">
          <EmptyState
            icon={<Compass className="h-5 w-5" aria-hidden="true" />}
            title="Service not available"
            description={error || "This service could not be found."}
            action={
              <Button onClick={() => router.push("/customer/services")}>
                Back to services
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="p-6 sm:p-8">
                <span className="inline-flex items-center rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-soft-foreground">
                  {service.category.name}
                </span>

                <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {service.title}
                </h1>

                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground">
                  {service.description}
                </p>

                <dl className="mt-8 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-surface-muted p-4">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      Service duration
                    </dt>
                    <dd className="mt-2 text-lg font-semibold text-foreground">
                      {service.duration} minutes
                    </dd>
                  </div>

                  <div className="rounded-lg border border-border bg-surface-muted p-4">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      Service location
                    </dt>
                    <dd className="mt-2 text-lg font-semibold text-foreground">
                      {service.location || "Not specified"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-8 border-t border-border pt-6">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <FileText className="h-4.5 w-4.5 text-muted-foreground" aria-hidden="true" />
                    About {service.category.name}
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {service.category.description || service.category.name}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 sm:p-8">
                <h2 className="text-base font-semibold text-foreground">
                  Service provider
                </h2>

                <div className="mt-5 flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-lg font-semibold text-primary-soft-foreground">
                    {service.provider.name.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3 className="font-semibold text-foreground">
                      {service.provider.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <BadgeCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                      Verified BookEase provider
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <aside className="lg:col-span-1">
            <Card className="lg:sticky lg:top-24">
              <CardContent className="p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Service price
                </p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
                  {formatCurrency(service.price)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Price set by the provider
                </p>

                <dl className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Category</dt>
                    <dd className="text-right font-medium text-foreground">
                      {service.category.name}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Duration</dt>
                    <dd className="font-medium text-foreground">
                      {service.duration} min
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Availability</dt>
                    <dd className="font-medium text-success-foreground">
                      Available
                    </dd>
                  </div>
                </dl>

                <Button
                  size="lg"
                  className="mt-6 w-full"
                  onClick={() =>
                    router.push(`/customer/services/${service.id}/book`)
                  }
                >
                  <CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />
                  Book this service
                </Button>

                <p className="mt-3 text-center text-xs text-muted-foreground">
                  You&apos;ll review the appointment details before confirming.
                </p>
              </CardContent>
            </Card>
          </aside>
        </div>
      )}
    </DashboardShell>
  );
}
