"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Store,
  User,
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
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  API_URL,
  clearAuth,
  formatCurrency,
  formatDateTime,
  getToken,
} from "@/lib/api";

type Booking = {
  id: string;
  bookingDate: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  totalPrice: number;
  notes: string | null;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  service: {
    title: string;
    category: { name: string };
    provider: {
      id: string;
      name: string;
      email: string;
      phone: string | null;
    };
  };
};

type BookingStatus =
  | "ALL"
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED";

type TransitionStatus = "CONFIRMED" | "COMPLETED" | "CANCELLED";

const transitionCopy: Record<
  TransitionStatus,
  { title: string; description: string; confirm: string }
> = {
  CONFIRMED: {
    title: "Confirm booking",
    description:
      "The customer will be notified that their appointment has been confirmed.",
    confirm: "Confirm booking",
  },
  COMPLETED: {
    title: "Mark booking as completed",
    description:
      "Use this once the service has been delivered. The booking will be closed as completed.",
    confirm: "Mark as completed",
  },
  CANCELLED: {
    title: "Cancel booking",
    description:
      "This cancels the appointment for both the customer and the provider. This cannot be undone.",
    confirm: "Cancel booking",
  },
};

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingAction, setPendingAction] = useState<{
    booking: Booking;
    status: TransitionStatus;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus>("ALL");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBookings, setTotalBookings] = useState(0);
  const [totalFilteredBookings, setTotalFilteredBookings] = useState(0);

  const [stats, setStats] = useState({
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  });

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search: search.trim(),
        status: statusFilter,
      });

      const response = await fetch(
        `${API_URL}/api/admin/bookings?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch bookings.");
      }

      setBookings(data.bookings || []);
      setTotalBookings(data.totalBookings || 0);
      setTotalFilteredBookings(data.totalFilteredBookings || 0);
      setTotalPages(data.totalPages || 1);

      setStats({
        pending: data.pendingBookings || 0,
        confirmed: data.confirmedBookings || 0,
        completed: data.completedBookings || 0,
        cancelled: data.cancelledBookings || 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const confirmTransition = async () => {
    if (!pendingAction) return;

    const { booking, status } = pendingAction;

    try {
      setUpdatingId(booking.id);
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/bookings/${booking.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update booking.");
      }

      const labels: Record<TransitionStatus, string> = {
        CONFIRMED: "confirmed",
        COMPLETED: "marked as completed",
        CANCELLED: "cancelled",
      };

      setSuccess(`Booking successfully ${labels[status]}.`);
      setPendingAction(null);
      await fetchBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUpdatingId("");
    }
  };

  const hasFilters = search.trim() !== "" || statusFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setPage(1);
  };

  return (
    <DashboardShell role="ADMIN" navItems={adminNav}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Admin console"
          title="Booking management"
          description="Follow every booking on the platform and step in when an appointment needs attention."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchBookings}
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
          <Alert variant="error" title="Could not load bookings" role="alert">
            {error}
          </Alert>
        )}

        {success && (
          <Alert variant="success" role="status">
            {success}
          </Alert>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <StatSkeleton key={index} />
            ))
          ) : (
            <>
              <StatCard
                label="Total bookings"
                value={totalBookings.toLocaleString("en-IN")}
                icon={<CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="neutral"
              />
              <StatCard
                label="Pending"
                value={stats.pending.toLocaleString("en-IN")}
                icon={<Clock className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="warning"
              />
              <StatCard
                label="Confirmed"
                value={stats.confirmed.toLocaleString("en-IN")}
                icon={<CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="info"
              />
              <StatCard
                label="Completed"
                value={stats.completed.toLocaleString("en-IN")}
                icon={<CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="success"
              />
              <StatCard
                label="Cancelled"
                value={stats.cancelled.toLocaleString("en-IN")}
                icon={<FileText className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="error"
              />
            </>
          )}
        </div>

        <Card>
          <CardHeader className="gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="text"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search booking ID, customer, service or provider"
                  className="pl-9"
                  aria-label="Search bookings"
                />
              </div>

              <Select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as BookingStatus);
                  setPage(1);
                }}
                aria-label="Filter by status"
              >
                <option value="ALL">All booking statuses</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {bookings.length} of{" "}
                {totalFilteredBookings.toLocaleString("en-IN")} matching bookings
                · {totalBookings.toLocaleString("en-IN")} total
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
              <div className="space-y-5">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : bookings.length === 0 ? (
              <EmptyState
                icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
                title="No bookings match your filters"
                description="Try another search term or choose a different booking status."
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
                <div className="space-y-5">
                  {bookings.map((booking) => (
                    <article
                      key={booking.id}
                      className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Badge variant="primary">
                            {booking.service.category.name}
                          </Badge>
                          <h3 className="mt-2 text-lg font-semibold text-foreground">
                            {booking.service.title}
                          </h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Reference {booking.id}
                          </p>
                        </div>
                        <BookingStatusBadge status={booking.status} />
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="rounded-lg bg-surface-muted p-4">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            <User className="h-3.5 w-3.5" aria-hidden="true" />
                            Customer
                          </p>
                          <p className="mt-2 font-medium text-foreground">
                            {booking.customer.name}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            {booking.customer.email}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            {booking.customer.phone || "Not provided"}
                          </p>
                        </div>

                        <div className="rounded-lg bg-surface-muted p-4">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            <Store className="h-3.5 w-3.5" aria-hidden="true" />
                            Provider
                          </p>
                          <p className="mt-2 font-medium text-foreground">
                            {booking.service.provider.name}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            {booking.service.provider.email}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            {booking.service.provider.phone || "Not provided"}
                          </p>
                        </div>

                        <div className="rounded-lg bg-surface-muted p-4">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            <CalendarCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Appointment
                          </p>
                          <p className="mt-2 font-medium text-foreground">
                            {formatCurrency(booking.totalPrice)}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatDateTime(booking.bookingDate)}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Created {formatDateTime(booking.createdAt)}
                          </p>
                        </div>
                      </div>

                      {booking.notes && (
                        <div className="mt-4 rounded-lg border border-border p-4">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            Customer notes
                          </p>
                          <p className="mt-2 text-sm text-foreground">
                            {booking.notes}
                          </p>
                        </div>
                      )}

                      {booking.status === "PENDING" && (
                        <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-5">
                          <Button
                            size="sm"
                            loading={updatingId === booking.id && pendingAction?.status === "CONFIRMED"}
                            disabled={updatingId === booking.id}
                            onClick={() =>
                              setPendingAction({
                                booking,
                                status: "CONFIRMED",
                              })
                            }
                          >
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Confirm booking
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={updatingId === booking.id}
                            onClick={() =>
                              setPendingAction({
                                booking,
                                status: "CANCELLED",
                              })
                            }
                          >
                            Cancel booking
                          </Button>
                        </div>
                      )}

                      {booking.status === "CONFIRMED" && (
                        <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-5">
                          <Button
                            variant="success"
                            size="sm"
                            disabled={updatingId === booking.id}
                            onClick={() =>
                              setPendingAction({
                                booking,
                                status: "COMPLETED",
                              })
                            }
                          >
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Mark as completed
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={updatingId === booking.id}
                            onClick={() =>
                              setPendingAction({
                                booking,
                                status: "CANCELLED",
                              })
                            }
                          >
                            Cancel booking
                          </Button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>

                {totalFilteredBookings > 0 && (
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    disabled={loading}
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={pendingAction !== null}
        onClose={() => {
          if (!updatingId) setPendingAction(null);
        }}
        title={pendingAction ? transitionCopy[pendingAction.status].title : ""}
        description={
          pendingAction ? transitionCopy[pendingAction.status].description : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingAction(null)}
              disabled={updatingId !== ""}
            >
              Keep as is
            </Button>
            <Button
              variant={
                pendingAction?.status === "CANCELLED"
                  ? "danger"
                  : pendingAction?.status === "COMPLETED"
                    ? "success"
                    : "primary"
              }
              onClick={confirmTransition}
              loading={updatingId !== ""}
            >
              {pendingAction
                ? transitionCopy[pendingAction.status].confirm
                : "Confirm"}
            </Button>
          </>
        }
      >
        {pendingAction && (
          <div className="rounded-lg border border-border bg-surface-muted p-4">
            <p className="font-medium text-foreground">
              {pendingAction.booking.service.title}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {pendingAction.booking.customer.name} ·{" "}
              {formatCurrency(pendingAction.booking.totalPrice)} ·{" "}
              {formatDateTime(pendingAction.booking.bookingDate)}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Booking reference {pendingAction.booking.id}
            </p>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
