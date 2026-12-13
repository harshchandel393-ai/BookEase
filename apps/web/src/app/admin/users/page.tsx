"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Files,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { DashboardShell, adminNav } from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton, StatSkeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { API_URL, clearAuth, formatDate, getToken, initials } from "@/lib/api";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "CUSTOMER" | "PROVIDER" | "ADMIN";
  isActive: boolean;
  createdAt: string;
};

type UsersResponse = {
  success: boolean;
  totalUsers: number;
  currentPage: number;
  totalPages: number;
  limit: number;
  users: User[];
  message?: string;
};

const roleConfig: Record<User["role"], { label: string; variant: BadgeVariant }> = {
  CUSTOMER: { label: "Customer", variant: "primary" },
  PROVIDER: { label: "Provider", variant: "info" },
  ADMIN: { label: "Administrator", variant: "warning" },
};

const PAGE_SIZE = 10;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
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
        role: roleFilter,
      });

      const response = await fetch(
        `${API_URL}/api/admin/users?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data: UsersResponse = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load users.");
      }

      setUsers(data.users);
      setTotalUsers(data.totalUsers);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  const confirmToggle = async () => {
    if (!pendingUser) return;

    const user = pendingUser;

    try {
      setUpdatingId(user.id);
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/users/${user.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isActive: !user.isActive }),
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update user status.");
      }

      setSuccess(
        `${user.name}'s account has been ${
          user.isActive ? "deactivated" : "activated"
        }.`,
      );
      setPendingUser(null);
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DashboardShell role="ADMIN" navItems={adminNav}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Admin console"
          title="User management"
          description="Review every registered account, confirm their role and control access to the platform."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchUsers}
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
          <Alert variant="error" title="Could not load users" role="alert">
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
                label="Total users"
                value={totalUsers.toLocaleString("en-IN")}
                icon={<Users className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="primary"
              />
              <StatCard
                label="Shown on this page"
                value={users.length}
                icon={<UserCheck className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="info"
                hint="Up to 10 accounts per page"
              />
              <StatCard
                label="Page"
                value={totalPages === 0 ? 0 : page}
                icon={<Files className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="neutral"
                hint={`of ${totalPages} page${totalPages === 1 ? "" : "s"}`}
              />
            </>
          )}
        </div>

        <Card>
          <CardHeader className="gap-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="relative w-full md:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name or email"
                  className="pl-9"
                  aria-label="Search users"
                />
              </div>

              <Select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                aria-label="Filter by role"
                className="md:w-56"
              >
                <option value="ALL">All roles</option>
                <option value="CUSTOMER">Customers</option>
                <option value="PROVIDER">Providers</option>
                <option value="ADMIN">Administrators</option>
              </Select>
            </div>

            <p className="text-sm text-muted-foreground">
              Showing {users.length} of {totalUsers.toLocaleString("en-IN")}{" "}
              matching accounts
            </p>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-14 w-full" />
                ))}
              </div>
            ) : users.length === 0 ? (
              <EmptyState
                icon={<Users className="h-6 w-6" aria-hidden="true" />}
                title="No accounts match your search"
                description="Try a different name, email or role filter to find the account you are looking for."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="pb-3 pr-4">Account</th>
                      <th className="px-4 pb-3">Phone</th>
                      <th className="px-4 pb-3">Role</th>
                      <th className="px-4 pb-3">Status</th>
                      <th className="px-4 pb-3">Joined</th>
                      <th className="pb-3 pl-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr
                        key={user.id}
                        className="border-b border-border/60 last:border-0"
                      >
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary-soft-foreground">
                              {initials(user.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {user.name}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-muted-foreground">
                          {user.phone || "Not provided"}
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant={roleConfig[user.role].variant}>
                            {roleConfig[user.role].label}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant={user.isActive ? "success" : "error"}>
                            {user.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-sm text-muted-foreground">
                          {formatDate(user.createdAt)}
                        </td>
                        <td className="py-4 pl-4 text-right">
                          {user.role === "ADMIN" ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                              <ShieldCheck
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Protected
                            </span>
                          ) : (
                            <Button
                              variant={user.isActive ? "danger" : "success"}
                              size="sm"
                              loading={updatingId === user.id}
                              onClick={() => setPendingUser(user)}
                            >
                              {user.isActive ? "Deactivate" : "Activate"}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && users.length > 0 && (
              <div className="mt-5">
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
        open={pendingUser !== null}
        onClose={() => {
          if (!updatingId) setPendingUser(null);
        }}
        title={pendingUser?.isActive ? "Deactivate account" : "Activate account"}
        description={
          pendingUser
            ? `${pendingUser.name} will ${
                pendingUser.isActive
                  ? "lose access to their BookEase account until it is reactivated"
                  : "regain access to their BookEase account"
              }.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingUser(null)}
              disabled={updatingId !== null}
            >
              Cancel
            </Button>
            <Button
              variant={pendingUser?.isActive ? "danger" : "success"}
              onClick={confirmToggle}
              loading={updatingId !== null}
            >
              {pendingUser?.isActive ? "Deactivate account" : "Activate account"}
            </Button>
          </>
        }
      >
        {pendingUser && (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary-soft-foreground">
              {initials(pendingUser.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground">
                {pendingUser.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {pendingUser.email}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
