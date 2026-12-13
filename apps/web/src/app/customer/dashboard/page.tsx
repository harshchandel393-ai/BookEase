"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Compass,
  Heart,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  DashboardShell,
  customerNav,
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
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StatSkeleton } from "@/components/ui/skeleton";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  API_URL,
  clearAuth,
  formatCurrency,
  formatDate,
  formatRelativeTime,
} from "@/lib/api";

type Booking = {
  id: string;
  bookingDate: string;
  status: string;
  totalPrice: number;
  service: {
    title: string;
    price: number;
    provider: {
      name: string;
    };
  };
};

type DashboardData = {
  user: {
    name: string;
    email: string;
    role: string;
  };
  stats: {
    totalBookings: number;
    activeBookings: number;
    totalFavorites: number;
  };
  recentBookings: Booking[];
};

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

const notificationIcons: Record<
  string,
  { icon: typeof Bell; className: string }
> = {
  BOOKING_COMPLETED: { icon: CheckCircle2, className: "text-success" },
  BOOKING_CANCELLED: { icon: XCircle, className: "text-error" },
  BOOKING_CONFIRMED: { icon: CalendarCheck, className: "text-info" },
};

export default function CustomerDashboard() {
  const router = useRouter();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [notificationActionId, setNotificationActionId] = useState("");

  const loadNotifications = useCallback(
    async (token: string) => {
      setNotificationLoading(true);
      setNotificationError("");

      try {
        const response = await fetch(`${API_URL}/api/notifications`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load notifications.");
        }

        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      } catch (err) {
        setNotificationError(
          err instanceof Error ? err.message : "Unable to load notifications.",
        );
      } finally {
        setNotificationLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/customer/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          if (response.status === 401) {
            clearAuth();
            router.replace("/login");
            return;
          }

          throw new Error(data.message || "Unable to load dashboard.");
        }

        if (active) {
          setDashboard(data);
          loadNotifications(token);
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

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router, loadNotifications]);

  async function handleMarkAsRead(id: string) {
    const token = localStorage.getItem("bookease_token");
    if (!token) {
      router.replace("/login");
      return;
    }

    setNotificationActionId(id);
    setNotificationError("");

    try {
      const response = await fetch(`${API_URL}/api/notifications/${id}/read`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notification.");
      }

      await loadNotifications(token);
    } catch (err) {
      setNotificationError(
        err instanceof Error ? err.message : "Unable to update notification.",
      );
    } finally {
      setNotificationActionId("");
    }
  }

  async function handleMarkAllAsRead() {
    const token = localStorage.getItem("bookease_token");
    if (!token) {
      router.replace("/login");
      return;
    }

    setNotificationActionId("all");
    setNotificationError("");

    try {
      const response = await fetch(`${API_URL}/api/notifications/read-all`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update notifications.");
      }

      await loadNotifications(token);
    } catch (err) {
      setNotificationError(
        err instanceof Error ? err.message : "Unable to update notifications.",
      );
    } finally {
      setNotificationActionId("");
    }
  }

  const firstName = dashboard?.user.name?.split(" ")[0] ?? "";

  return (
    <DashboardShell role="CUSTOMER" navItems={customerNav}>
      <PageHeader
        eyebrow="Overview"
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        description="Review your bookings, saved services and recent activity at a glance."
        actions={
          <>
            <Link href="/customer/services">
              <Button>
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore services
              </Button>
            </Link>
            <Link href="/customer/bookings">
              <Button variant="secondary">View bookings</Button>
            </Link>
          </>
        }
      />

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          <StatSkeleton />
          <StatSkeleton />
          <StatSkeleton />
        </div>
      ) : error || !dashboard ? (
        <div className="mt-8">
          <Alert variant="error" title="We couldn't load your dashboard">
            {error || "Please sign in again to continue."}
          </Alert>
          <Button
            className="mt-4"
            variant="secondary"
            onClick={() => router.replace("/login")}
          >
            Go to sign in
          </Button>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <section className="grid gap-5 sm:grid-cols-3">
            <StatCard
              label="Total bookings"
              value={dashboard.stats.totalBookings}
              icon={<CalendarDays className="h-4.5 w-4.5" aria-hidden="true" />}
              tone="primary"
            />
            <StatCard
              label="Active bookings"
              value={dashboard.stats.activeBookings}
              icon={<CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />}
              tone="info"
            />
            <StatCard
              label="Saved services"
              value={dashboard.stats.totalFavorites}
              icon={<Heart className="h-4.5 w-4.5" aria-hidden="true" />}
              tone="error"
            />
          </section>

          <section className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader className="flex-row items-center justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>Recent bookings</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Your latest service appointments.
                  </p>
                </div>
                <Link
                  href="/customer/bookings"
                  className="text-sm font-medium text-primary hover:text-primary-hover"
                >
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                {dashboard.recentBookings.length === 0 ? (
                  <EmptyState
                    icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
                    title="No bookings yet"
                    description="Browse services and make your first booking to see it here."
                    action={
                      <Link href="/customer/services">
                        <Button size="sm">Explore services</Button>
                      </Link>
                    }
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {dashboard.recentBookings.map((booking) => (
                      <li
                        key={booking.id}
                        className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {booking.service.title}
                          </p>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {booking.service.provider.name} ·{" "}
                            {formatDate(booking.bookingDate)}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                          <span className="font-semibold text-foreground">
                            {formatCurrency(booking.totalPrice)}
                          </span>
                          <BookingStatusBadge status={booking.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="flex-row items-center justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2">
                    Notifications
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-soft-foreground">
                        {unreadCount} new
                      </span>
                    )}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Booking updates and alerts.
                  </p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={notificationLoading}
                    onClick={() => {
                      const token = localStorage.getItem("bookease_token");
                      if (token) loadNotifications(token);
                    }}
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${notificationLoading ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    Refresh
                  </Button>
                  {unreadCount > 0 && (
                    <Button
                      size="sm"
                      variant="subtle"
                      onClick={handleMarkAllAsRead}
                      disabled={notificationActionId !== ""}
                    >
                      {notificationActionId === "all"
                        ? "Updating…"
                        : "Mark all read"}
                    </Button>
                  )}
                </div>

                {notificationError && (
                  <Alert variant="error">{notificationError}</Alert>
                )}

                {notificationLoading && notifications.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Loading notifications…
                  </p>
                ) : notifications.length === 0 ? (
                  <EmptyState
                    icon={<Bell className="h-5 w-5" aria-hidden="true" />}
                    title="No notifications"
                    description="Booking updates will appear here."
                    className="py-10"
                  />
                ) : (
                  <ul className="space-y-3">
                    {notifications.map((notification) => {
                      const config = notificationIcons[notification.type];
                      const Icon = config?.icon ?? Bell;

                      return (
                        <li
                          key={notification.id}
                          className={`rounded-lg border p-3.5 ${
                            notification.isRead
                              ? "border-border bg-surface"
                              : "border-primary/30 bg-primary-soft/40"
                          }`}
                        >
                          <div className="flex gap-3">
                            <Icon
                              className={`mt-0.5 h-4.5 w-4.5 shrink-0 ${
                                config?.className ?? "text-muted-foreground"
                              }`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-foreground">
                                  {notification.title}
                                </p>
                                {!notification.isRead && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                )}
                              </div>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {notification.message}
                              </p>
                              <div className="mt-2 flex items-center justify-between gap-3">
                                <span className="text-xs text-muted-foreground">
                                  {formatRelativeTime(notification.createdAt)}
                                </span>
                                {!notification.isRead ? (
                                  <button
                                    onClick={() =>
                                      handleMarkAsRead(notification.id)
                                    }
                                    disabled={notificationActionId !== ""}
                                    className="text-xs font-semibold text-primary hover:text-primary-hover disabled:opacity-50"
                                  >
                                    {notificationActionId === notification.id
                                      ? "Updating…"
                                      : "Mark read"}
                                  </button>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    Read
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
