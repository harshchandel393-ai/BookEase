"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  MapPin,
  Pencil,
  Plus,
  Power,
  Wrench,
} from "lucide-react";
import {
  DashboardShell,
  providerNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { CardSkeleton } from "@/components/ui/skeleton";
import { API_URL, clearAuth, formatCurrency } from "@/lib/api";

type Service = {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: number;
  location: string | null;
  isActive: boolean;
  category: {
    name: string;
  };
};

export default function MyServicesPage() {
  const router = useRouter();

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchServices = useCallback(async () => {
    try {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/provider/services`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to load services.");
      }

      setServices(data.services || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  async function toggleService(service: Service) {
    setError("");

    const token = localStorage.getItem("bookease_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setUpdatingId(service.id);

    try {
      const response = await fetch(
        `${API_URL}/api/provider/services/${service.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            isActive: !service.isActive,
          }),
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update service status.");
      }

      setServices((currentServices) =>
        currentServices.map((item) =>
          item.id === service.id
            ? { ...item, isActive: data.service.isActive }
            : item,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <DashboardShell role="PROVIDER" navItems={providerNav}>
      <PageHeader
        eyebrow="Provider workspace"
        title="My services"
        description="Manage the services you offer and keep your listings up to date."
        actions={
          <Link
            href="/provider/services/new"
            className={buttonVariants({ size: "sm" })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add service
          </Link>
        }
      />

      {error && (
        <Alert variant="error" className="mt-6">
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          className="mt-6"
          icon={<Wrench className="h-5 w-5" aria-hidden="true" />}
          title="No services yet"
          description="Create your first service so customers can find and book it."
          action={
            <Link
              href="/provider/services/new"
              className={buttonVariants({ size: "sm" })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create a service
            </Link>
          }
        />
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {services.map((service) => (
            <Card key={service.id} className="flex flex-col">
              <CardHeader className="gap-3">
                <div className="flex items-start justify-between gap-3">
                  <Badge variant="primary">
                    {service.category?.name || "Uncategorised"}
                  </Badge>
                  <Badge variant={service.isActive ? "success" : "neutral"}>
                    {service.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <CardTitle className="text-lg">{service.title}</CardTitle>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col gap-5">
                <p className="text-sm leading-6 text-muted-foreground">
                  {service.description}
                </p>

                <div className="grid grid-cols-2 gap-4 border-t border-border pt-5">
                  <div>
                    <p className="text-xs text-muted-foreground">Price</p>
                    <p className="mt-1 text-lg font-semibold text-foreground">
                      {formatCurrency(service.price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Duration</p>
                    <p className="mt-1 flex items-center gap-1.5 text-lg font-semibold text-foreground">
                      <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {service.duration} min
                    </p>
                  </div>
                </div>

                {service.location && (
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    {service.location}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap gap-3 border-t border-border pt-5">
                  <Link
                    href={`/provider/services/edit/${service.id}`}
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit service
                  </Link>

                  <Button
                    type="button"
                    size="sm"
                    variant={service.isActive ? "outline" : "success"}
                    onClick={() => toggleService(service)}
                    loading={updatingId === service.id}
                  >
                    <Power className="h-4 w-4" aria-hidden="true" />
                    {service.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
