"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Star } from "lucide-react";
import {
  DashboardShell,
  providerNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StatSkeleton, Skeleton } from "@/components/ui/skeleton";
import { API_URL, clearAuth, formatDate } from "@/lib/api";
import { cn } from "@/lib/utils";

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: {
    name: string;
  };
  service: {
    id: string;
    title: string;
  };
};

function StarRating({ rating }: { rating: number }) {
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={cn(
            "h-4 w-4",
            index < rating
              ? "fill-warning text-warning"
              : "fill-transparent text-muted-foreground/40",
          )}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export default function ProviderReviewsPage() {
  const router = useRouter();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [totalReviews, setTotalReviews] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReviews = async () => {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/provider/reviews`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
          clearAuth();
          router.push("/login");
          return;
        }

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load reviews.");
        }

        setReviews(data.reviews || []);
        setTotalReviews(data.totalReviews || 0);
        setAverageRating(data.averageRating || 0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [router]);

  return (
    <DashboardShell role="PROVIDER" navItems={providerNav}>
      <PageHeader
        eyebrow="Provider workspace"
        title="Customer reviews"
        description="Read the feedback customers leave after using your services."
      />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {loading ? (
          <>
            <StatSkeleton />
            <StatSkeleton />
          </>
        ) : (
          <>
            <StatCard
              label="Total reviews"
              value={totalReviews}
              icon={<MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />}
              tone="primary"
            />
            <StatCard
              label="Average rating"
              value={
                <span className="flex items-center gap-2">
                  {averageRating.toFixed(1)}
                  <Star
                    className="h-5 w-5 fill-warning text-warning"
                    aria-hidden="true"
                  />
                </span>
              }
              hint="Across all of your services"
              icon={<Star className="h-4.5 w-4.5" aria-hidden="true" />}
              tone="warning"
            />
          </>
        )}
      </div>

      <Card className="mt-6">
        <div className="border-b border-border p-5 sm:p-6">
          <h2 className="text-base font-semibold text-foreground">
            All customer feedback
          </h2>
        </div>

        <CardContent className="p-5 sm:p-6">
          {error ? (
            <Alert variant="error">{error}</Alert>
          ) : loading ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
              title="No reviews yet"
              description="Reviews will appear here once customers rate your completed services."
            />
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="rounded-lg border border-border bg-surface-muted p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        {review.user.name}
                      </h3>
                      <p className="mt-1 text-sm text-primary">
                        {review.service.title}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="flex justify-end">
                        <StarRating rating={review.rating} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  </div>

                  {review.comment && (
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                      {review.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
