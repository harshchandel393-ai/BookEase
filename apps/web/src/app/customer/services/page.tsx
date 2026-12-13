"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Clock,
  Compass,
  Heart,
  MapPin,
  Search,
} from "lucide-react";
import {
  DashboardShell,
  customerNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { API_URL, clearAuth, formatCurrency } from "@/lib/api";
import { cn } from "@/lib/utils";

type Category = {
  id: string;
  name: string;
};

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
  };
  provider: {
    id: string;
    name: string;
  };
};

export default function CustomerServicesPage() {
  const router = useRouter();

  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [favoriteLoadingId, setFavoriteLoadingId] = useState<string | null>(
    null,
  );

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [favoriteMessage, setFavoriteMessage] = useState("");

  useEffect(() => {
    async function loadInitialData() {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [categoryResponse, favoriteResponse] = await Promise.all([
          fetch(`${API_URL}/api/customer/categories`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${API_URL}/api/customer/favorites`, {
            headers,
            cache: "no-store",
          }),
        ]);

        if (
          categoryResponse.status === 401 ||
          favoriteResponse.status === 401
        ) {
          clearAuth();
          router.replace("/login");
          return;
        }

        const categoryData = await categoryResponse.json();
        const favoriteData = await favoriteResponse.json();

        if (!categoryResponse.ok || !categoryData.success) {
          throw new Error(
            categoryData.message || "Unable to load categories.",
          );
        }

        if (!favoriteResponse.ok || !favoriteData.success) {
          throw new Error(favoriteData.message || "Unable to load favorites.");
        }

        setCategories(categoryData.categories || []);

        setFavoriteIds(
          (favoriteData.favorites || []).map(
            (favorite: { service: { id: string } }) => favorite.service.id,
          ),
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load initial data.",
        );
      }
    }

    loadInitialData();
  }, [router]);

  useEffect(() => {
    let active = true;

    async function loadServices() {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      setLoading(true);
      setSearchLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (categoryId) {
          params.set("categoryId", categoryId);
        }

        if (search.trim()) {
          params.set("search", search.trim());
        }

        const response = await fetch(
          `${API_URL}/api/customer/services?${params.toString()}`,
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
          throw new Error(data.message || "Unable to load services.");
        }

        if (active) {
          setServices(data.services || []);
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
          setSearchLoading(false);
        }
      }
    }

    const timer = setTimeout(() => {
      loadServices();
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [router, categoryId, search]);

  const toggleFavorite = async (serviceId: string) => {
    const isFavorite = favoriteIds.includes(serviceId);

    try {
      setFavoriteLoadingId(serviceId);
      setFavoriteMessage("");
      setError("");

      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        isFavorite
          ? `${API_URL}/api/customer/favorites/${serviceId}`
          : `${API_URL}/api/customer/favorites`,
        {
          method: isFavorite ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          ...(isFavorite
            ? {}
            : {
                body: JSON.stringify({ serviceId }),
              }),
        },
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        clearAuth();
        router.replace("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update favorites.");
      }

      setFavoriteIds((previous) =>
        isFavorite
          ? previous.filter((id) => id !== serviceId)
          : [...previous, serviceId],
      );

      setFavoriteMessage(
        isFavorite
          ? "Service removed from favorites."
          : "Service added to favorites.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update favorites.",
      );
    } finally {
      setFavoriteLoadingId(null);
    }
  };

  const activeCategoryName = useMemo(
    () => categories.find((c) => c.id === categoryId)?.name,
    [categories, categoryId],
  );

  return (
    <DashboardShell role="CUSTOMER" navItems={customerNav}>
      <PageHeader
        eyebrow="Marketplace"
        title="Explore services"
        description="Discover trusted professionals and find the right service for your needs."
        actions={
          <Link href="/customer/favorites">
            <Button variant="secondary">
              <Heart className="h-4 w-4" aria-hidden="true" />
              Favorites
            </Button>
          </Link>
        }
      />

      <div className="mt-8 space-y-6">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search cleaning, plumbing, beauty…"
                className="h-11 w-full rounded-lg border border-input bg-surface pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/25"
              />
            </div>

            <Button
              variant="secondary"
              className="h-11"
              onClick={() => {
                setSearch("");
                setCategoryId("");
              }}
            >
              Clear filters
            </Button>
          </div>
        </div>

        {favoriteMessage && (
          <Alert variant="success">{favoriteMessage}</Alert>
        )}

        {error && <Alert variant="error">{error}</Alert>}

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Browse by category
            </h2>
            <span className="text-sm text-muted-foreground">
              {categories.length} categories
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            <button
              onClick={() => setCategoryId("")}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                categoryId === ""
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-surface text-muted-foreground hover:text-foreground",
              )}
            >
              All services
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setCategoryId(category.id)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  categoryId === category.id
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-surface text-muted-foreground hover:text-foreground",
                )}
              >
                {category.name}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              {activeCategoryName ?? "All available services"}
            </h2>
            {!loading && (
              <p className="text-sm text-muted-foreground">
                {services.length} {services.length === 1 ? "service" : "services"}{" "}
                found
              </p>
            )}
          </div>

          {error && services.length === 0 ? null : loading || searchLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : services.length === 0 ? (
            <EmptyState
              icon={<Compass className="h-5 w-5" aria-hidden="true" />}
              title="No services found"
              description="Try a different search term or browse another category."
              action={
                <Button
                  onClick={() => {
                    setSearch("");
                    setCategoryId("");
                  }}
                >
                  Show all services
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => {
                const isFavorite = favoriteIds.includes(service.id);
                const isUpdating = favoriteLoadingId === service.id;

                return (
                  <article
                    key={service.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3 p-5 pb-3">
                      <Badge variant="primary">{service.category.name}</Badge>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(service.id)}
                        disabled={isUpdating}
                        aria-label={
                          isFavorite
                            ? "Remove from favorites"
                            : "Add to favorites"
                        }
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50",
                          isFavorite
                            ? "border-error/30 bg-error-soft text-error"
                            : "border-border bg-surface text-muted-foreground hover:text-error",
                        )}
                      >
                        <Heart
                          className="h-4 w-4"
                          fill={isFavorite ? "currentColor" : "none"}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="flex flex-1 flex-col px-5 pb-5">
                      <h3 className="text-lg font-semibold text-foreground">
                        {service.title}
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                        {service.description}
                      </p>

                      <dl className="mt-4 space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Briefcase
                            className="h-4 w-4 shrink-0 text-muted-foreground/70"
                            aria-hidden="true"
                          />
                          <span className="truncate">{service.provider.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin
                            className="h-4 w-4 shrink-0 text-muted-foreground/70"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {service.location || "Location not specified"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock
                            className="h-4 w-4 shrink-0 text-muted-foreground/70"
                            aria-hidden="true"
                          />
                          <span>{service.duration} minutes</span>
                        </div>
                      </dl>

                      <div className="mt-5 flex items-end justify-between gap-3 border-t border-border pt-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Price</p>
                          <p className="mt-0.5 text-xl font-semibold text-foreground">
                            {formatCurrency(service.price)}
                          </p>
                        </div>

                        <Link href={`/customer/services/${service.id}`}>
                          <Button size="sm">View details</Button>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
