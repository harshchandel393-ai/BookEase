"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Timer,
  User,
  XCircle,
} from "lucide-react";
import {
  DashboardShell,
  providerNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { CardSkeleton } from "@/components/ui/skeleton";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  API_URL,
  clearAuth,
  formatCurrency,
  formatDateTime,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type Booking = {
  id: string;
  bookingDate: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  totalPrice: number;
  notes: string | null;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  service: {
    id: string;
    title: string;
    price: number;
    duration: number;
    location: string | null;
  };
};

type StatusAction = {
  booking: Booking;
  status: "CONFIRMED" | "COMPLETED" | "CANCELLED";
};

const filters = [
  { key: "ALL", label: "All bookings" },
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
] as const;

export default function ProviderBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<string>("ALL");
  const [pendingAction, setPendingAction] = useState<StatusAction | null>(null);

  const fetchBookings = useCallback(async () => {
    try {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/provider/bookings`, {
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

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setBookings(data.bookings || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const updateStatus = async (
    bookingId: string,
    status: "CONFIRMED" | "CANCELLED" | "COMPLETED",
  ) => {
    try {
      setUpdatingId(bookingId);
      setError("");

      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/provider/bookings/${bookingId}/status`,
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
        router.replace("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update booking.");
      }

      await fetchBookings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update booking.",
      );
    } finally {
      setUpdatingId(null);
      setPendingAction(null);
    }
  };

  const filteredBookings =
    filter === "ALL"
      ? bookings
      : bookings.filter((booking) => booking.status === filter);

  const counts = {
    ALL: bookings.length,
    PENDING: bookings.filter((b) => b.status === "PENDING").length,
    CONFIRMED: bookings.filter((b) => b.status === "CONFIRMED").length,
    COMPLETED: bookings.filter((b) => b.status === "COMPLETED").length,
    CANCELLED: bookings.filter((b) => b.status === "CANCELLED").length,
  };

  const modalCopy = pendingAction
    ? pendingAction.status === "CONFIRMED"
      ? {
          title: "Confirm this appointment?",
          description:
            "The customer will be notified that their booking has been confirmed.",
          confirmLabel: "Confirm booking",
          variant: "primary" as const,
        }
      : pendingAction.status === "COMPLETED"
        ? {
            title: "Mark this booking as completed?",
            description:
              "This records the service as delivered and updates your earnings. This can't be undone.",
            confirmLabel: "Mark as completed",
            variant: "success" as const,
          }
        : {
            title: "Cancel this booking?",
            description:
              "The customer will be informed that the appointment has been cancelled. This can't be undone.",
            confirmLabel: "Cancel booking",
            variant: "danger" as const,
          }
    : null;

  return (
    <DashboardShell role="PROVIDER" navItems={providerNav}>
      <PageHeader
        eyebrow="Provider workspace"
        title="Booking management"
        description="Review customer requests, update appointment status and keep your schedule organised."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setLoading(true);
              fetchBookings();
            }}
            disabled={loading}
          >
            <RefreshCw
              className={cn("h-4 w-4", loading && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {filters.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={active}
              className={cn(
                "rounded-xl border p-4 text-left transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-surface-subtle",
              )}
            >
              <p className="text-sm font-medium">{item.label}</p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight">
                {counts[item.key]}
              </p>
            </button>
          );
        })}
      </div>

      {error && (
        <Alert variant="error" className="mt-5">
          {error}
        </Alert>
      )}

      <div className="mt-6 space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
            title="No bookings found"
            description={
              filter === "ALL"
                ? "New customer booking requests will appear here."
                : `There are no ${filter.toLowerCase()} bookings right now.`
            }
          />
        ) : (
          filteredBookings.map((booking) => (
            <Card key={booking.id}>
              <CardHeader className="gap-4 border-b border-border sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <CardTitle className="text-lg">
                      {booking.service.title}
                    </CardTitle>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Booking reference: {booking.id}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Booking amount
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                    {formatCurrency(booking.totalPrice)}
                  </p>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 pt-5 sm:pt-6">
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Customer
                    </p>
                    <p className="flex items-center gap-2 font-medium text-foreground">
                      <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {booking.customer.name}
                    </p>
                    <p className="flex items-center gap-2 break-all text-sm text-muted-foreground">
                      <Mail className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      {booking.customer.email}
                    </p>
                    {booking.customer.phone && (
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        {booking.customer.phone}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Appointment
                    </p>
                    <p className="flex items-center gap-2 font-medium text-foreground">
                      <CalendarClock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {formatDateTime(booking.bookingDate)}
                    </p>
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Timer className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {booking.service.duration} minutes
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Service location
                    </p>
                    <p className="flex items-center gap-2 font-medium text-foreground">
                      <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      {booking.service.location || "Not specified"}
                    </p>
                  </div>
                </div>

                {booking.notes && (
                  <div className="rounded-lg bg-surface-muted p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Customer notes
                    </p>
                    <p className="mt-1.5 text-sm text-foreground">
                      {booking.notes}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
                  {booking.status === "PENDING" && (
                    <>
                      <Button
                        size="sm"
                        loading={updatingId === booking.id}
                        onClick={() => updateStatus(booking.id, "CONFIRMED")}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Confirm booking
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updatingId === booking.id}
                        onClick={() =>
                          setPendingAction({ booking, status: "CANCELLED" })
                        }
                        className="text-error-foreground hover:bg-error-soft"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Cancel booking
                      </Button>
                    </>
                  )}

                  {booking.status === "CONFIRMED" && (
                    <>
                      <Button
                        variant="success"
                        size="sm"
                        disabled={updatingId === booking.id}
                        onClick={() =>
                          setPendingAction({ booking, status: "COMPLETED" })
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Mark as completed
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={updatingId === booking.id}
                        onClick={() =>
                          setPendingAction({ booking, status: "CANCELLED" })
                        }
                        className="text-error-foreground hover:bg-error-soft"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Cancel booking
                      </Button>
                    </>
                  )}

                  {(booking.status === "COMPLETED" ||
                    booking.status === "CANCELLED") && (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      No further actions available for this booking.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Modal
        open={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        title={modalCopy?.title || ""}
        description={modalCopy?.description}
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPendingAction(null)}
              disabled={updatingId !== null}
            >
              Keep as is
            </Button>
            <Button
              variant={modalCopy?.variant || "primary"}
              size="sm"
              loading={updatingId === pendingAction?.booking.id}
              onClick={() => {
                if (pendingAction) {
                  updateStatus(pendingAction.booking.id, pendingAction.status);
                }
              }}
            >
              {modalCopy?.confirmLabel}
            </Button>
          </>
        }
      >
        {pendingAction && (
          <p className="text-sm text-muted-foreground">
            {pendingAction.booking.service.title} ·{" "}
            {pendingAction.booking.customer.name}
          </p>
        )}
      </Modal>
    </DashboardShell>
  );
}
