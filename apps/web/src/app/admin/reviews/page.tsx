"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Mail,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  Store,
  Trash2,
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
import { API_URL, clearAuth, formatDate, getToken } from "@/lib/api";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  service: {
    title: string;
    category: { name: string };
    provider: {
      id: string;
      name: string;
      email: string;
    };
  };
};

type RatingCount = {
  rating: number;
  count: number;
};

const defaultRatingCounts: RatingCount[] = [
  { rating: 5, count: 0 },
  { rating: 4, count: 0 },
  { rating: 3, count: 0 },
  { rating: 2, count: 0 },
  { rating: 1, count: 0 },
];

const PAGE_SIZE = 10;

function StarRating({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={
            index < rating
              ? "h-4 w-4 fill-warning text-warning"
              : "h-4 w-4 text-border"
          }
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [totalFilteredReviews, setTotalFilteredReviews] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [ratingCounts, setRatingCounts] =
    useState<RatingCount[]>(defaultRatingCounts);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pendingReview, setPendingReview] = useState<Review | null>(null);

  const fetchReviews = useCallback(async () => {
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
        rating: ratingFilter,
      });

      const response = await fetch(
        `${API_URL}/api/admin/reviews?${params.toString()}`,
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
        throw new Error(data.message || "Unable to fetch reviews.");
      }

      setReviews(data.reviews || []);
      setAverageRating(data.averageRating || 0);
      setTotalReviews(data.totalReviews || 0);
      setTotalFilteredReviews(data.totalFilteredReviews || 0);
      setTotalPages(data.totalPages || 1);
      setRatingCounts(data.ratingCounts || defaultRatingCounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [page, search, ratingFilter]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const confirmDelete = async () => {
    if (!pendingReview) return;

    const review = pendingReview;

    try {
      setDeletingId(review.id);
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`${API_URL}/api/admin/reviews/${review.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        throw new Error("Your session has expired. Please sign in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete review.");
      }

      setSuccess("Review deleted.");
      setPendingReview(null);

      if (reviews.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchReviews();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setDeletingId("");
    }
  };

  const getRatingCount = (rating: number) =>
    ratingCounts.find((item) => item.rating === rating)?.count || 0;

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleRatingChange = (value: string) => {
    setRatingFilter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setRatingFilter("ALL");
    setPage(1);
  };

  const hasFilters = search.trim() !== "" || ratingFilter !== "ALL";

  return (
    <DashboardShell role="ADMIN" navItems={adminNav}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Admin console"
          title="Review moderation"
          description="Keep customer feedback trustworthy by reviewing ratings and removing anything that breaks the guidelines."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchReviews}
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
          <Alert variant="error" title="Could not load reviews" role="alert">
            {error}
          </Alert>
        )}

        {success && (
          <Alert variant="success" role="status">
            {success}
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
                label="Total reviews"
                value={totalReviews.toLocaleString("en-IN")}
                icon={<MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="primary"
              />
              <StatCard
                label="Average rating"
                value={
                  <span className="inline-flex items-baseline gap-1.5">
                    {averageRating.toFixed(1)}
                    <span className="text-sm font-normal text-muted-foreground">
                      / 5
                    </span>
                  </span>
                }
                icon={<Star className="h-4.5 w-4.5" aria-hidden="true" />}
                tone="warning"
                hint="Across every customer review"
              />
            </>
          )}
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-foreground">
              Rating distribution
            </h2>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = getRatingCount(rating);
                const percentage = totalReviews
                  ? (count / totalReviews) * 100
                  : 0;

                return (
                  <div key={rating} className="flex items-center gap-4">
                    <span className="flex w-16 items-center gap-1 text-sm font-medium text-muted-foreground">
                      {rating}
                      <Star
                        className="h-3.5 w-3.5 fill-warning text-warning"
                        aria-hidden="true"
                      />
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full bg-warning transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-sm text-muted-foreground">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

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
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder="Search customer, service, provider or feedback"
                  maxLength={100}
                  className="pl-9"
                  aria-label="Search reviews"
                />
              </div>

              <Select
                value={ratingFilter}
                onChange={(event) => handleRatingChange(event.target.value)}
                aria-label="Filter by rating"
              >
                <option value="ALL">All ratings</option>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </Select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {reviews.length} of{" "}
                {totalFilteredReviews.toLocaleString("en-IN")} matching reviews ·{" "}
                {totalReviews.toLocaleString("en-IN")} total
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
            ) : reviews.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
                title="No reviews match your filters"
                description="Try a different search term or choose another star rating."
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
                  {reviews.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Badge variant="primary">
                            {review.service.category.name}
                          </Badge>
                          <h3 className="mt-2 text-lg font-semibold text-foreground">
                            {review.service.title}
                          </h3>
                        </div>
                        <div className="text-right">
                          <StarRating rating={review.rating} />
                          <p className="mt-1 text-xs text-muted-foreground">
                            {review.rating} / 5
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-lg bg-surface-muted p-4">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            <User className="h-3.5 w-3.5" aria-hidden="true" />
                            Customer
                          </p>
                          <p className="mt-2 font-medium text-foreground">
                            {review.user.name}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            {review.user.email}
                          </p>
                        </div>

                        <div className="rounded-lg bg-surface-muted p-4">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            <Store className="h-3.5 w-3.5" aria-hidden="true" />
                            Provider
                          </p>
                          <p className="mt-2 font-medium text-foreground">
                            {review.service.provider.name}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            {review.service.provider.email}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-border pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Customer feedback
                        </p>
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground">
                          {review.comment || "No written comment provided."}
                        </p>
                        <p className="mt-3 text-xs text-muted-foreground">
                          Reviewed on {formatDate(review.createdAt)}
                        </p>
                      </div>

                      <div className="mt-5 flex justify-end border-t border-border pt-5">
                        <Button
                          variant="danger"
                          size="sm"
                          loading={deletingId === review.id}
                          onClick={() => setPendingReview(review)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Delete review
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>

                {totalFilteredReviews > 0 && (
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
        open={pendingReview !== null}
        onClose={() => {
          if (!deletingId) setPendingReview(null);
        }}
        title="Delete review"
        description="This permanently removes the review. This action cannot be undone."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingReview(null)}
              disabled={deletingId !== ""}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmDelete}
              loading={deletingId !== ""}
            >
              Delete review
            </Button>
          </>
        }
      >
        {pendingReview && (
          <div className="rounded-lg border border-border bg-surface-muted p-4">
            <StarRating rating={pendingReview.rating} />
            <p className="mt-3 text-sm text-foreground">
              {pendingReview.comment || "No written comment provided."}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              {pendingReview.user.name} · {pendingReview.service.title}
            </p>
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
