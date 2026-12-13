"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  CalendarCheck,
  CalendarX2,
  CircleCheckBig,
  CircleDollarSign,
  CircleSlash,
  Clock,
  Pause,
  RefreshCw,
  ScrollText,
  Star,
  Users,
  UserCog,
  Wrench,
} from "lucide-react";
import {
  DashboardShell,
  adminNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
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
import { API_URL, formatCurrency, formatDate } from "@/lib/api";
import { cn } from "@/lib/utils";

type Stats = {
  totalCustomers: number;
  totalProviders: number;
  totalServices: number;
  activeServices: number;
  inactiveServices: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  completedBookingCount: number;
  totalRevenue: number;
};

type Booking = {
  id: string;
  status: string;
  totalPrice: number;
  bookingDate: string;
  customer: {
    name: string;
    email: string;
  };
  service: {
    title: string;
    provider: {
      name: string;
    };
  };
};

type DashboardResponse = {
  success: boolean;
  stats: Stats;
  recentBookings: Booking[];
  message?: string;
};

const managementLinks = [
  {
    title: "User management",
    description: "Review every customer and provider account.",
    href: "/admin/users",
    icon: Users,
  },
  {
    title: "Service management",
    description: "Oversee the services listed on BookEase.",
    href: "/admin/services",
    icon: Wrench,
  },
  {
    title: "Booking management",
    description: "Monitor bookings across the platform.",
    href: "/admin/bookings",
    icon: CalendarCheck,
  },
  {
    title: "Reviews management",
    description: "Moderate ratings and customer feedback.",
    href: "/admin/reviews",
    icon: Star,
  },
  {
    title: "Activity logs",
    description: "Audit administrative actions over time.",
    href: "/admin/activity-logs",
    icon: ScrollText,
  },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        throw new Error("Please sign in with your administrator account.");
      }

      const response = await fetch(`${API_URL}/api/admin/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const data: DashboardResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load dashboard.");
      }

      setStats(data.stats);
      setBookings(data.recentBookings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const platformCards = stats
    ? [
        {
          label: "Customers",
          value: stats.totalCustomers,
          icon: <Users className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "primary" as const,
        },
        {
          label: "Providers",
          value: stats.totalProviders,
          icon: <UserCog className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "info" as const,
        },
        {
          label: "Services",
          value: stats.totalServices,
          icon: <Wrench className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "primary" as const,
        },
        {
          label: "Active services",
          value: stats.activeServices,
          icon: <BadgeCheck className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "success" as const,
        },
        {
          label: "Inactive services",
          value: stats.inactiveServices,
          icon: <Pause className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "neutral" as const,
        },
        {
          label: "Total bookings",
          value: stats.totalBookings,
          icon: <CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "info" as const,
        },
        {
          label: "Pending bookings",
          value: stats.pendingBookings,
          icon: <Clock className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "warning" as const,
        },
        {
          label: "Confirmed bookings",
          value: stats.confirmedBookings,
          icon: <Activity className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "info" as const,
        },
        {
          label: "Completed bookings",
          value: stats.completedBookings,
          icon: <CircleCheckBig className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "success" as const,
        },
        {
          label: "Cancelled bookings",
          value: stats.cancelledBookings,
          icon: <CircleSlash className="h-4.5 w-4.5" aria-hidden="true" />,
          tone: "error" as const,
        },
      ]
    : [];

  return (
    <DashboardShell role="ADMIN" navItems={adminNav}>
      <PageHeader
        eyebrow="Admin console"
        title="Platform overview"
        description="Monitor users, providers, services, bookings and revenue across BookEase."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
          >
            <RefreshCw
              className={cn("h-4 w-4", refreshing && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      {error && (
        <Alert
          variant="error"
          className="mt-6"
          title="Dashboard unavailable"
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchDashboard()}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {loading ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <StatSkeleton key={index} />
            ))}
          </div>
          <Skeleton className="mt-8 h-40 w-full" />
        </>
      ) : stats ? (
        <>
          <section className="mt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Platform management
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {managementLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group rounded-xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-sm font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                    <p className="mt-4 text-sm font-semibold text-primary">
                      Open
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Platform statistics
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {platformCards.map((card) => (
                <StatCard
                  key={card.label}
                  label={card.label}
                  value={card.value.toLocaleString("en-IN")}
                  icon={card.icon}
                  tone={card.tone}
                />
              ))}
            </div>
          </section>

          <section className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardContent className="flex flex-col gap-2 p-6 sm:p-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                  <CircleDollarSign className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-medium text-muted-foreground">
                  Total platform revenue
                </p>
                <p className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  {formatCurrency(stats.totalRevenue)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Revenue from completed bookings only.
                </p>
                <p className="text-xs text-muted-foreground">
                  Based on {stats.completedBookingCount} completed bookings
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Booking health</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Active bookings needing attention
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Pending
                  </span>
                  <span className="font-semibold text-foreground">
                    {stats.pendingBookings}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                    Confirmed
                  </span>
                  <span className="font-semibold text-foreground">
                    {stats.confirmedBookings}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CircleCheckBig className="h-4 w-4" aria-hidden="true" />
                    Completed
                  </span>
                  <span className="font-semibold text-foreground">
                    {stats.completedBookings}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CalendarX2 className="h-4 w-4" aria-hidden="true" />
                    Cancelled
                  </span>
                  <span className="font-semibold text-foreground">
                    {stats.cancelledBookings}
                  </span>
                </div>
              </CardContent>
            </Card>
          </section>

          <section className="mt-10">
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle>Recent bookings</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Latest booking activity across the platform.
                  </p>
                </div>
                <Link
                  href="/admin/bookings"
                  className="text-sm font-semibold text-primary hover:text-primary-hover"
                >
                  View all bookings
                </Link>
              </CardHeader>
              <CardContent>
                {bookings.length === 0 ? (
                  <EmptyState
                    icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
                    title="No bookings yet"
                    description="New bookings will appear here as customers start booking services."
                  />
                ) : (
                  <div className="space-y-3">
                    {bookings.map((booking) => (
                      <div
                        key={booking.id}
                        className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-foreground">
                              {booking.service.title}
                            </h3>
                            <BookingStatusBadge status={booking.status} />
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {booking.customer.name} ·{" "}
                            {booking.service.provider.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(booking.bookingDate)}
                          </p>
                        </div>
                        <p className="font-semibold text-foreground">
                          {formatCurrency(booking.totalPrice)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        </>
      ) : null}

      {!loading && !stats && !error && (
        <EmptyState
          className="mt-8"
          title="No dashboard data"
          description="Dashboard information isn't available right now."
          action={
            <Link
              href="/admin/dashboard"
              className={buttonVariants({ size: "sm" })}
            >
              Reload
            </Link>
          }
        />
      )}
    </DashboardShell>
  );
}
