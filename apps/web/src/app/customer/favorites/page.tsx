"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Compass, Heart, MapPin, Trash2, UserRound } from "lucide-react";
import {
  DashboardShell,
  customerNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { API_URL, clearAuth, formatCurrency } from "@/lib/api";

type Favorite = {
  id: string;
  createdAt: string;
  service: {
    id: string;
    title: string;
    description: string;
    price: number;
    duration: number;
    location: string | null;
    isActive: boolean;
    category?: {
      name: string;
    };
    provider?: {
      id: string;
      name: string;
    };
  };
};

export default function CustomerFavoritesPage() {
  const router = useRouter();

  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Favorite | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchFavorites = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/customer/favorites`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        clearAuth();
        router.push("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load favorites.");
      }

      setFavorites(data.favorites || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const removeFavorite = async (serviceId: string) => {
    try {
      setRemovingId(serviceId);
      setError("");
      setNotice("");

      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/customer/favorites/${serviceId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to remove favorite.");
      }

      setFavorites((previous) =>
        previous.filter((favorite) => favorite.service.id !== serviceId),
      );

      setRemoveTarget(null);
      setNotice("Service removed from your favorites.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <DashboardShell role="CUSTOMER" navItems={customerNav}>
      <PageHeader
        eyebrow="Saved"
        title="Favorites"
        description="Services you've saved to book later."
        actions={
          <Link href="/customer/services">
            <Button variant="secondary">
              <Compass className="h-4 w-4" aria-hidden="true" />
              Explore services
            </Button>
          </Link>
        }
      />

      {notice && (
        <div className="mt-6">
          <Alert variant="success">{notice}</Alert>
        </div>
      )}
      {error && (
        <div className="mt-6">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      <div className="mt-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <Card key={item} className="h-72 animate-pulse bg-surface-subtle" />
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-5 w-5" aria-hidden="true" />}
            title="No favorites yet"
            description="Save services you're interested in and they'll appear here."
            action={
              <Link href="/customer/services">
                <Button>Explore services</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((favorite) => {
              const service = favorite.service;

              return (
                <article
                  key={favorite.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-border bg-surface-muted p-5">
                    <div className="min-w-0">
                      <Badge variant="primary">
                        {service.category?.name || "Service"}
                      </Badge>
                      <h2 className="mt-2.5 truncate text-lg font-semibold text-foreground">
                        {service.title}
                      </h2>
                    </div>
                    <Heart
                      className="h-5 w-5 shrink-0 text-error"
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="mb-5 line-clamp-3 text-sm leading-6 text-muted-foreground">
                      {service.description}
                    </p>

                    <dl className="mb-5 space-y-2.5 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <UserRound
                          className="h-4 w-4 shrink-0 text-muted-foreground/70"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {service.provider?.name || "Provider"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <MapPin
                          className="h-4 w-4 shrink-0 text-muted-foreground/70"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {service.location || "Location not specified"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock
                          className="h-4 w-4 shrink-0 text-muted-foreground/70"
                          aria-hidden="true"
                        />
                        <span>{service.duration} minutes</span>
                      </div>
                    </dl>

                    <div className="mt-auto border-t border-border pt-4">
                      <div className="mb-4 flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">
                          Price
                        </span>
                        <span className="text-xl font-semibold text-foreground">
                          {formatCurrency(service.price)}
                        </span>
                      </div>

                      {!service.isActive && (
                        <div className="mb-3">
                          <Alert variant="warning">
                            This service is currently unavailable.
                          </Alert>
                        </div>
                      )}

                      <div className="flex flex-col gap-2">
                        {service.isActive ? (
                          <Link
                            href={`/customer/services/${service.id}`}
                            className="w-full"
                          >
                            <Button className="w-full">View details</Button>
                          </Link>
                        ) : (
                          <Button disabled className="w-full">
                            Currently unavailable
                          </Button>
                        )}

                        <Button
                          variant="outline"
                          className="w-full text-error"
                          onClick={() => setRemoveTarget(favorite)}
                          disabled={removingId === service.id}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          {removingId === service.id
                            ? "Removing…"
                            : "Remove"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={removeTarget !== null}
        onClose={() => {
          if (removingId) return;
          setRemoveTarget(null);
        }}
        title="Remove from favorites?"
        description="You can always add this service back to your favorites later."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setRemoveTarget(null)}
              disabled={removingId !== null}
            >
              Keep
            </Button>
            <Button
              variant="danger"
              loading={removingId !== null}
              onClick={() =>
                removeTarget && removeFavorite(removeTarget.service.id)
              }
            >
              Remove
            </Button>
          </>
        }
      >
        {removeTarget && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {removeTarget.service.title}
            </span>{" "}
            will be removed from your saved services.
          </p>
        )}
      </Modal>
    </DashboardShell>
  );
}
