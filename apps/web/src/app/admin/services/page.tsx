"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  PauseCircle,
  RefreshCw,
  Search,
  Star,
  Wrench,
} from "lucide-react";
import { DashboardShell, adminNav } from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { CardSkeleton, StatSkeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import {
  API_URL,
  clearAuth,
  formatCurrency,
  getToken,
} from "@/lib/api";

type Service = {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: number;
  location: string | null;
  isActive: boolean;
  createdAt: string;
  provider: {
    id: string;
    name: string;
    email: string;
  };
  category: {
    name: string;
  };
  _count: {
    bookings: number;
    reviews: number;
  };
};

type Category = {
  id: string;
  name: string;
};

type ServicesResponse = {
  success: boolean;
  totalServices: number;
  activeServices: number;
  inactiveServices: number;
  totalFilteredServices: number;
  currentPage: number;
  totalPages: number;
  limit: number;
  categories: Category[];
  services: Service[];
  message?: string;
};

const PAGE_SIZE = 10;

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [pendingService, setPendingService] = useState<Service | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(1);

  const [totalServices, setTotalServices] = useState(0);
  const [activeServices, setActiveServices] = useState(0);
  const [inactiveServices, setInactiveServices] = useState(0);
  const [totalFilteredServices, setTotalFilteredServices] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        search: search.trim(),
        categoryId: categoryFilter,
        status: statusFilter,
      });

      const response = await fetch(
        `${API_URL}/api/admin/services?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data: ServicesResponse = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load services.");
      }

      setServices(data.services);
      setCategories(data.categories);

      setTotalServices(data.totalServices);
      setActiveServices(data.activeServices);
      setInactiveServices(data.inactiveServices);
      setTotalFilteredServices(data.totalFilteredServices);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, statusFilter]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, statusFilter]);

  const confirmToggle = async () => {
    if (!pendingService) return;

    const service = pendingService;

    try {
      setUpdatingId(service.id);
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/services/${service.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isActive: !service.isActive }),
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update service.");
      }

      setSuccess(
        `Service successfully ${
          data.service.isActive ? "activated" : "deactivated"
        }.`,
      );
      setPendingService(null);
      await fetchServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setUpdatingId("");
    }
  };

  const hasFilters =
    search.trim() !== "" || categoryFilter !== "ALL" || statusFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
  };

  return (
    <DashboardShell role="ADMIN" navItems={adminNav}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Admin console"
          title="Service management"
          description="Review every service listed on BookEase and control whether it stays visible to customers."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchServices}
              disabled={loading}
            >
              <RefreshCw
                className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"}
                aria-hidden="true"
              />
              Refresh
            </Button>
          }
        />

        {error && (
          <Alert variant="error" title="Could not load services" role="alert">
            {error}
          </Alert>
        )}

        {success && (
          <Alert variant="success" role="status">
            {success}
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {loading ? (
            <>
              <StatSkeleton />
              <StatSkeleton />
              <StatSkeleton />
            </>
          ) : (
            <>
              <StatCard
                label="Total services"
                value={totalServices.toLocaleString("en-IN")}
                icon={<Wrench className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="primary"
              />
              <StatCard
                label="Active services"
                value={activeServices.toLocaleString("en-IN")}
                icon={<CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="success"
              />
              <StatCard
                label="Inactive services"
                value={inactiveServices.toLocaleString("en-IN")}
                icon={<PauseCircle className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="warning"
              />
            </>
          )}
        </div>

        <Card>
          <CardHeader className="gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="relative md:col-span-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search title or description"
                  className="pl-9"
                  aria-label="Search services"
                />
              </div>

              <Select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter by category"
              >
                <option value="ALL">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>

              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by status"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {services.length} of{" "}
                {totalFilteredServices.toLocaleString("en-IN")} matching services
              </p>

              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : services.length === 0 ? (
              <EmptyState
                icon={<Wrench className="h-6 w-6" aria-hidden="true" />}
                title="No services match your filters"
                description="Adjust the search term, category or status filter to see more results."
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {services.map((service) => (
                    <article
                      key={service.id}
                      className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Badge variant="primary">{service.category.name}</Badge>
                          <h3 className="mt-2 text-lg font-semibold text-foreground">
                            {service.title}
                          </h3>
                        </div>
                        <Badge variant={service.isActive ? "success" : "error"}>
                          {service.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>

                      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                        {service.description}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-surface-muted p-3">
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <IndianRupee
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Price
                          </p>
                          <p className="mt-1 font-semibold text-foreground">
                            {formatCurrency(service.price)}
                          </p>
                        </div>

                        <div className="rounded-lg bg-surface-muted p-3">
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            Duration
                          </p>
                          <p className="mt-1 font-semibold text-foreground">
                            {service.duration} min
                          </p>
                        </div>

                        <div className="rounded-lg bg-surface-muted p-3">
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <CalendarCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Bookings
                          </p>
                          <p className="mt-1 font-semibold text-foreground">
                            {service._count.bookings}
                          </p>
                        </div>

                        <div className="rounded-lg bg-surface-muted p-3">
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            Reviews
                          </p>
                          <p className="mt-1 font-semibold text-foreground">
                            {service._count.reviews}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-border pt-4">
                        <p className="text-sm font-medium text-foreground">
                          {service.provider.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {service.provider.email}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {service.location || "Location not specified"}
                        </p>
                      </div>

                      <div className="mt-5">
                        <Button
                          variant={service.isActive ? "danger" : "success"}
                          size="sm"
                          className="w-full"
                          loading={updatingId === service.id}
                          onClick={() => setPendingService(service)}
                        >
                          {service.isActive
                            ? "Deactivate service"
                            : "Activate service"}
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>

                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  disabled={loading}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={pendingService !== null}
        onClose={() => {
          if (!updatingId) setPendingService(null);
        }}
        title={
          pendingService?.isActive ? "Deactivate service" : "Activate service"
        }
        description={
          pendingService
            ? pendingService.isActive
              ? "This service will be hidden from customers until it is activated again."
              : "This service will become visible to customers across BookEase."
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingService(null)}
              disabled={updatingId !== ""}
            >
              Cancel
            </Button>
            <Button
              variant={pendingService?.isActive ? "danger" : "success"}
              onClick={confirmToggle}
              loading={updatingId !== ""}
            >
              {pendingService?.isActive
                ? "Deactivate service"
                : "Activate service"}
            </Button>
          </>
        }
      >
        {pendingService && (
          <div className="rounded-lg border border-border bg-surface-muted p-4">
            <p className="font-medium text-foreground">{pendingService.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {pendingService.category.name} ·{" "}
              {formatCurrency(pendingService.price)}
            </p>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
