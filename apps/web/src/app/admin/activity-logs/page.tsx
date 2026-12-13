"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  RefreshCw,
  ScrollText,
  Search,
  UserCog,
} from "lucide-react";
import { DashboardShell, adminNav } from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { CardSkeleton, StatSkeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { API_URL, clearAuth, formatDateTime, getToken } from "@/lib/api";

type ActivityLog = {
  id: string;
  action: string;
  details: string;
  createdAt: string;
  admin: {
    id: string;
    name: string;
    email: string;
  };
};

type ActivityLogsResponse = {
  success: boolean;
  totalLogs: number;
  totalFilteredLogs: number;
  currentPage: number;
  totalPages: number;
  limit: number;
  activityLogs: ActivityLog[];
  message?: string;
};

function actionVariant(action: string): BadgeVariant {
  if (action.includes("ACTIVATED") || action.includes("COMPLETED")) {
    return "success";
  }

  if (action.includes("DEACTIVATED") || action.includes("CANCELLED")) {
    return "error";
  }

  if (action.includes("CONFIRMED")) {
    return "info";
  }

  return "neutral";
}

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [totalFilteredLogs, setTotalFilteredLogs] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchActivityLogs = useCallback(async () => {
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
      });

      if (debouncedSearch) {
        params.set("search", debouncedSearch);
      }

      const response = await fetch(
        `${API_URL}/api/admin/activity-logs?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data: ActivityLogsResponse = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch activity logs.");
      }

      setLogs(data.activityLogs || []);
      setTotalLogs(data.totalLogs ?? 0);
      setTotalFilteredLogs(data.totalFilteredLogs ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchActivityLogs();
  }, [fetchActivityLogs]);

  return (
    <DashboardShell role="ADMIN" navItems={adminNav}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Admin console"
          title="Activity logs"
          description="A running record of the administrative actions performed across BookEase."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchActivityLogs}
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
          <Alert
            variant="error"
            title="Could not load activity logs"
            role="alert"
            action={
              <Button variant="secondary" size="sm" onClick={fetchActivityLogs}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {loading ? (
            <>
              <StatSkeleton />
              <StatSkeleton />
            </>
          ) : (
            <>
              <StatCard
                label="Total activities recorded"
                value={totalLogs.toLocaleString("en-IN")}
                icon={<Activity className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="primary"
                hint="Every administrative action to date"
              />
              <StatCard
                label="Matching records"
                value={totalFilteredLogs.toLocaleString("en-IN")}
                icon={<ScrollText className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="neutral"
                hint={
                  debouncedSearch
                    ? `Filtered by "${debouncedSearch}"`
                    : "No search applied"
                }
              />
            </>
          )}
        </div>

        <Card>
          <CardHeader className="gap-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="activity-search"
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search action, details, admin name or email"
                maxLength={100}
                className="pl-9"
                aria-label="Search activity logs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {totalFilteredLogs.toLocaleString("en-IN")} matching
                records out of {totalLogs.toLocaleString("en-IN")} total
              </p>

              {search && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="space-y-4">
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : logs.length === 0 ? (
              <EmptyState
                icon={<ScrollText className="h-6 w-6" aria-hidden="true" />}
                title="No activity logs found"
                description="Try a different search term or clear the search field to see every record."
                action={
                  search ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSearch("")}
                    >
                      Clear search
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="space-y-6">
                <div className="space-y-4">
                  {logs.map((log) => (
                    <article
                      key={log.id}
                      className="rounded-xl border border-border bg-card p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <Badge variant={actionVariant(log.action)}>
                            {log.action.replaceAll("_", " ")}
                          </Badge>
                          <p className="mt-3 break-words text-sm text-foreground">
                            {log.details}
                          </p>
                        </div>

                        <span className="shrink-0 text-xs text-muted-foreground">
                          {formatDateTime(log.createdAt)}
                        </span>
                      </div>

                      <div className="mt-4 border-t border-border pt-4">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
                          Performed by
                        </p>
                        <p className="mt-1 text-sm font-medium text-foreground">
                          {log.admin?.name || "Unknown administrator"}
                        </p>
                        {log.admin?.email && (
                          <p className="text-xs text-muted-foreground">
                            {log.admin.email}
                          </p>
                        )}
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
    </DashboardShell>
  );
}
