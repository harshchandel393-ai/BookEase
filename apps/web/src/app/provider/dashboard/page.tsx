"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  BarChart3,
  Bell,
  CalendarCheck,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  IndianRupee,
  RefreshCw,
  Target,
  TrendingUp,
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
import { StatCard } from "@/components/ui/stat-card";
import { StatSkeleton, Skeleton } from "@/components/ui/skeleton";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  API_URL,
  clearAuth,
  formatCurrency,
  formatDate,
  formatRelativeTime,
  getStoredUser,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type Booking = {
  id: string;
  bookingDate: string;
  status: string;
  totalPrice: number;
  customer: {
    name: string;
    email: string;
  };
  service: {
    title: string;
    price: number;
  };
};

type DashboardData = {
  user: {
    name: string;
    email: string;
    role: string;
  };
  stats: {
    totalServices: number;
    activeServices: number;
    totalBookings: number;
    pendingBookings: number;
    completedBookings: number;
    totalEarnings: number;
  };
  recentBookings: Booking[];
};

type AnalyticsData = {
  totalEarnings: number;
  thisMonthEarnings: number;
  lastMonthEarnings: number;
  completedBookings: number;
  averageBookingValue: number;
  monthlyEarnings: {
    month: string;
    earnings: number;
  }[];
  bookingStatuses: {
    PENDING: number;
    CONFIRMED: number;
    COMPLETED: number;
    CANCELLED: number;
  };
};

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

const notificationIcons: Record<string, typeof Bell> = {
  BOOKING_CREATED: CalendarCheck,
  BOOKING_CANCELLED: CalendarX2,
  BOOKING_COMPLETED: CheckCircle2,
};

export default function ProviderDashboard() {
  const router = useRouter();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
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
          err instanceof Error
            ? err.message
            : "Unable to load notifications.",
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
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [dashboardResponse, analyticsResponse] = await Promise.all([
          fetch(`${API_URL}/api/provider/dashboard`, {
            headers,
            cache: "no-store",
          }),
          fetch(`${API_URL}/api/provider/analytics`, {
            headers,
            cache: "no-store",
          }),
        ]);

        const dashboardData = await dashboardResponse.json();
        const analyticsData = await analyticsResponse.json();

        if (!dashboardResponse.ok || !analyticsResponse.ok) {
          if (
            dashboardResponse.status === 401 ||
            analyticsResponse.status === 401
          ) {
            clearAuth();
            router.replace("/login");
            return;
          }

          if (
            dashboardResponse.status === 403 ||
            analyticsResponse.status === 403
          ) {
            throw new Error(
              "This dashboard is only available to service providers.",
            );
          }

          throw new Error(
            dashboardData.message ||
              analyticsData.message ||
              "Unable to load dashboard.",
          );
        }

        if (active) {
          setDashboard(dashboardData);
          setAnalytics(analyticsData.analytics);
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
      const response = await fetch(
        `${API_URL}/api/notifications/${id}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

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

  const user = getStoredUser();
  const firstName =
    dashboard?.user.name?.trim().split(/\s+/)[0] || user?.name?.split(" ")[0] || "";

  if (loading) {
    return (
      <DashboardShell role="PROVIDER" navItems={providerNav}>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full" />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <StatSkeleton key={index} />
          ))}
        </div>
      </DashboardShell>
    );
  }

  if (error || !dashboard || !analytics) {
    return (
      <DashboardShell role="PROVIDER" navItems={providerNav}>
        <Card className="mx-auto max-w-lg">
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-error-soft text-error-foreground">
              <CalendarX2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-foreground">
                We couldn&apos;t load your dashboard
              </h2>
              <p className="text-sm text-muted-foreground">
                {error || "Please sign in again to continue."}
              </p>
            </div>
            <Button onClick={() => router.replace("/login")}>
              Go to sign in
            </Button>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  const businessStats = [
    {
      label: "Total services",
      value: dashboard.stats.totalServices,
      icon: <Wrench className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "primary" as const,
    },
    {
      label: "Active services",
      value: dashboard.stats.activeServices,
      icon: <BadgeCheck className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "success" as const,
    },
    {
      label: "Total bookings",
      value: dashboard.stats.totalBookings,
      icon: <CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "info" as const,
    },
    {
      label: "Pending requests",
      value: dashboard.stats.pendingBookings,
      icon: <Clock className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "warning" as const,
    },
    {
      label: "Completed bookings",
      value: dashboard.stats.completedBookings,
      icon: <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "success" as const,
    },
    {
      label: "Total earnings",
      value: formatCurrency(dashboard.stats.totalEarnings),
      icon: <IndianRupee className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "primary" as const,
    },
  ];

  const earningsCards = [
    {
      label: "This month",
      value: formatCurrency(analytics.thisMonthEarnings),
      hint: "Earnings from completed bookings",
      icon: <TrendingUp className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "success" as const,
    },
    {
      label: "Last month",
      value: formatCurrency(analytics.lastMonthEarnings),
      hint: "Previous month's earnings",
      icon: <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "info" as const,
    },
    {
      label: "Average booking value",
      value: formatCurrency(analytics.averageBookingValue),
      hint: "Average per completed booking",
      icon: <CircleDollarSign className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "primary" as const,
    },
    {
      label: "Completed bookings",
      value: analytics.completedBookings,
      hint: "Successfully completed services",
      icon: <Target className="h-4.5 w-4.5" aria-hidden="true" />,
      tone: "warning" as const,
    },
  ];

  const maxEarnings = Math.max(
    ...analytics.monthlyEarnings.map((item) => item.earnings),
    1,
  );

  const statusItems = [
    {
      label: "Pending",
      value: analytics.bookingStatuses.PENDING,
      color: "bg-warning",
      textColor: "text-warning-foreground",
    },
    {
      label: "Confirmed",
      value: analytics.bookingStatuses.CONFIRMED,
      color: "bg-info",
      textColor: "text-info-foreground",
    },
    {
      label: "Completed",
      value: analytics.bookingStatuses.COMPLETED,
      color: "bg-success",
      textColor: "text-success-foreground",
    },
    {
      label: "Cancelled",
      value: analytics.bookingStatuses.CANCELLED,
      color: "bg-error",
      textColor: "text-error-foreground",
    },
  ];

  const totalStatusBookings = statusItems.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  return (
    <DashboardShell role="PROVIDER" navItems={providerNav}>
      <PageHeader
        eyebrow="Provider workspace"
        title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
        description="Track your bookings, manage services and keep your business running smoothly."
        actions={
          <>
            <Link
              href="/provider/services/new"
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "hidden sm:inline-flex",
              )}
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              Add service
            </Link>
            <Link
              href="/provider/bookings"
              className={buttonVariants({ size: "sm" })}
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              Manage bookings
            </Link>
          </>
        }
      />

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Business overview
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {businessStats.map((stat) => (
            <StatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              icon={stat.icon}
              tone={stat.tone}
            />
          ))}
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Business performance
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
              Earnings &amp; analytics
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Track revenue and understand how your bookings are performing.
            </p>
          </div>
          <p className="text-sm text-muted-foreground">Completed bookings only</p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {earningsCards.map((card) => (
            <StatCard
              key={card.label}
              label={card.label}
              value={card.value}
              hint={card.hint}
              icon={card.icon}
              tone={card.tone}
            />
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Monthly earnings</CardTitle>
              <p className="text-sm text-muted-foreground">
                Revenue over the last six months
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              {analytics.monthlyEarnings.map((item) => {
                const percentage =
                  item.earnings === 0
                    ? 0
                    : (item.earnings / maxEarnings) * 100;

                return (
                  <div key={item.month}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-muted-foreground">
                        {item.month}
                      </span>
                      <span className="text-sm font-semibold text-foreground">
                        {formatCurrency(item.earnings)}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between border-t border-border pt-5">
                <span className="text-sm text-muted-foreground">
                  Total lifetime earnings
                </span>
                <span className="text-lg font-semibold text-foreground">
                  {formatCurrency(analytics.totalEarnings)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Booking breakdown</CardTitle>
              <p className="text-sm text-muted-foreground">
                Status across all your bookings
              </p>
            </CardHeader>
            <CardContent>
              <div>
                <p className="text-3xl font-semibold tracking-tight text-foreground">
                  {totalStatusBookings}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Total bookings
                </p>
              </div>

              <div className="mt-6 space-y-5">
                {statusItems.map((item) => {
                  const percentage =
                    totalStatusBookings > 0
                      ? (item.value / totalStatusBookings) * 100
                      : 0;

                  return (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-muted-foreground">
                          {item.label}
                        </span>
                        <span className={cn("text-sm font-semibold", item.textColor)}>
                          {item.value}
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className={cn("h-full rounded-full", item.color)}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mt-10">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <CardTitle>Notifications</CardTitle>
                {unreadCount > 0 && (
                  <Badge variant="error">{unreadCount} unread</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Updates about your customer bookings.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const token = localStorage.getItem("bookease_token");
                  if (token) loadNotifications(token);
                }}
                disabled={notificationLoading}
              >
                <RefreshCw
                  className={cn(
                    "h-4 w-4",
                    notificationLoading && "animate-spin",
                  )}
                  aria-hidden="true"
                />
                Refresh
              </Button>
              {unreadCount > 0 && (
                <Button
                  size="sm"
                  onClick={handleMarkAllAsRead}
                  disabled={notificationActionId !== ""}
                  loading={notificationActionId === "all"}
                >
                  Mark all as read
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {notificationError && (
              <Alert variant="error">{notificationError}</Alert>
            )}

            {notificationLoading && notifications.length === 0 ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, index) => (
                  <Skeleton key={index} className="h-20 w-full" />
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <EmptyState
                icon={<Bell className="h-5 w-5" aria-hidden="true" />}
                title="No notifications yet"
                description="You'll be notified here when customers book or update appointments."
              />
            ) : (
              notifications.map((notification) => {
                const Icon =
                  notificationIcons[notification.type] || Bell;

                return (
                  <div
                    key={notification.id}
                    className={cn(
                      "flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between",
                      notification.isRead
                        ? "border-border bg-surface"
                        : "border-primary/25 bg-primary-soft/50",
                    )}
                  >
                    <div className="flex gap-3">
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                          notification.isRead
                            ? "bg-surface-subtle text-muted-foreground"
                            : "bg-primary-soft text-primary-soft-foreground",
                        )}
                      >
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-foreground">
                            {notification.title}
                          </h3>
                          {!notification.isRead && (
                            <span className="h-2 w-2 rounded-full bg-primary" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatRelativeTime(notification.createdAt)}
                        </p>
                      </div>
                    </div>

                    {!notification.isRead ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMarkAsRead(notification.id)}
                        disabled={notificationActionId !== ""}
                        loading={notificationActionId === notification.id}
                        className="shrink-0"
                      >
                        Mark as read
                      </Button>
                    ) : (
                      <span className="shrink-0 text-xs font-medium text-muted-foreground">
                        Read
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>

      <section className="mt-10">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>Recent booking requests</CardTitle>
              <p className="text-sm text-muted-foreground">
                Your latest customer appointments.
              </p>
            </div>
            <Link
              href="/provider/bookings"
              className="text-sm font-semibold text-primary hover:text-primary-hover"
            >
              View all bookings
            </Link>
          </CardHeader>
          <CardContent>
            {dashboard.recentBookings.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
                title="No booking requests yet"
                description="New customer bookings will appear here as soon as they are made."
              />
            ) : (
              <div className="space-y-3">
                {dashboard.recentBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-foreground">
                        {booking.service.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {booking.customer.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(booking.bookingDate)}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
                      <p className="font-semibold text-foreground">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                      <BookingStatusBadge status={booking.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </DashboardShell>
  );
}
