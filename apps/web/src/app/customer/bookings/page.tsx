"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock,
  Compass,
  MapPin,
  RefreshCw,
  Star,
  UserRound,
} from "lucide-react";
import {
  DashboardShell,
  customerNav,
} from "@/components/layout/dashboard-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { API_URL, clearAuth, formatCurrency, formatDate } from "@/lib/api";
import { cn } from "@/lib/utils";

type Booking = {
  id: string;
  bookingDate: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  totalPrice: number;
  notes?: string | null;
  createdAt: string;
  service: {
    id: string;
    title: string;
    price: number;
    duration: number;
    location?: string | null;
    provider: {
      name: string;
      email: string;
    };
    reviews?: {
      id: string;
      rating: number;
      comment: string | null;
    }[];
  };
};

const filters = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;

type Filter = (typeof filters)[number];

const filterLabels: Record<Filter, string> = {
  ALL: "All",
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export default function CustomerBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activeFilter, setActiveFilter] = useState<Filter>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/customer/bookings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        clearAuth();
        router.push("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setBookings(data.bookings || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const filteredBookings = useMemo(() => {
    if (activeFilter === "ALL") return bookings;

    return bookings.filter((booking) => booking.status === activeFilter);
  }, [bookings, activeFilter]);

  const counts = useMemo(() => {
    return {
      ALL: bookings.length,
      PENDING: bookings.filter((b) => b.status === "PENDING").length,
      CONFIRMED: bookings.filter((b) => b.status === "CONFIRMED").length,
      COMPLETED: bookings.filter((b) => b.status === "COMPLETED").length,
      CANCELLED: bookings.filter((b) => b.status === "CANCELLED").length,
    };
  }, [bookings]);

  const cancelBooking = async (bookingId: string) => {
    try {
      setCancellingId(bookingId);

      const token = localStorage.getItem("bookease_token");

      const response = await fetch(
        `${API_URL}/api/customer/bookings/${bookingId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to cancel booking.");
      }

      setCancelTarget(null);
      await fetchBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setCancellingId(null);
    }
  };

  const openReviewForm = (booking: Booking) => {
    setSelectedBooking(booking);
    setRating(0);
    setHoverRating(0);
    setComment("");
    setReviewError("");
    setReviewNotice("");
  };

  const closeReviewForm = () => {
    if (submittingReview) return;

    setSelectedBooking(null);
    setRating(0);
    setHoverRating(0);
    setComment("");
    setReviewError("");
  };

  const submitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedBooking || rating < 1 || rating > 5) {
      setReviewError("Please choose a rating between 1 and 5 stars.");
      return;
    }

    try {
      setSubmittingReview(true);
      setReviewError("");

      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/customer/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceId: selectedBooking.service.id,
          rating,
          comment: comment.trim(),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        clearAuth();
        router.push("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to submit your review.");
      }

      setSelectedBooking(null);
      setRating(0);
      setHoverRating(0);
      setComment("");
      setReviewNotice("Thanks for sharing your feedback.");

      await fetchBookings();
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const formatTime = (date: string) =>
    new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  return (
    <DashboardShell role="CUSTOMER" navItems={customerNav}>
      <PageHeader
        eyebrow="Bookings"
        title="My bookings"
        description="Track your appointments, review their status and manage each booking."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={fetchBookings}
              disabled={loading}
            >
              <RefreshCw
                className={cn("h-4 w-4", loading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Link href="/customer/services">
              <Button>
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore services
              </Button>
            </Link>
          </>
        }
      />

      {reviewNotice && (
        <div className="mt-6">
          <Alert variant="success">{reviewNotice}</Alert>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              activeFilter === filter
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-muted-foreground hover:text-foreground",
            )}
          >
            {filterLabels[filter]}
            <span
              className={cn(
                "rounded-full px-1.5 text-xs font-semibold",
                activeFilter === filter
                  ? "bg-white/20 text-white"
                  : "bg-surface-subtle text-muted-foreground",
              )}
            >
              {counts[filter]}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((item) => (
              <Card key={item}>
                <CardContent className="space-y-4 p-6">
                  <div className="h-5 w-1/3 animate-pulse rounded bg-surface-subtle" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-surface-subtle" />
                  <div className="h-11 w-40 animate-pulse rounded bg-surface-subtle" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <Alert
            variant="error"
            title="We couldn't load your bookings"
            action={
              <Button size="sm" variant="secondary" onClick={fetchBookings}>
                Try again
              </Button>
            }
          >
            {error}
          </Alert>
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
            title={
              activeFilter === "ALL"
                ? "No bookings yet"
                : `No ${filterLabels[activeFilter].toLowerCase()} bookings`
            }
            description={
              activeFilter === "ALL"
                ? "Your appointments will appear here once you book a service."
                : "There's nothing in this category right now."
            }
            action={
              <Link href="/customer/services">
                <Button>Explore services</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const existingReview = booking.service.reviews?.[0];

              return (
                <Card key={booking.id}>
                  <CardHeader className="flex-row items-start justify-between gap-4">
                    <div className="min-w-0">
                      <CardTitle className="truncate">
                        {booking.service.title}
                      </CardTitle>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Booking reference: {booking.id}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </CardHeader>

                  <CardContent>
                    <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          Appointment
                        </dt>
                        <dd className="mt-1.5 font-medium text-foreground">
                          {formatDate(booking.bookingDate)}
                        </dd>
                        <dd className="text-sm text-muted-foreground">
                          {formatTime(booking.bookingDate)}
                        </dd>
                      </div>

                      <div>
                        <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                          Provider
                        </dt>
                        <dd className="mt-1.5 font-medium text-foreground">
                          {booking.service.provider.name}
                        </dd>
                        <dd className="truncate text-sm text-muted-foreground">
                          {booking.service.provider.email}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          Amount
                        </dt>
                        <dd className="mt-1.5 text-xl font-semibold text-foreground">
                          {formatCurrency(booking.totalPrice)}
                        </dd>
                        <dd className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {booking.service.duration} minutes
                        </dd>
                      </div>

                      <div>
                        <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          Location
                        </dt>
                        <dd className="mt-1.5 text-sm text-foreground">
                          {booking.service.location || "Not specified"}
                        </dd>
                      </div>

                      <div className="sm:col-span-2">
                        <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          Notes
                        </dt>
                        <dd className="mt-1.5 text-sm text-muted-foreground">
                          {booking.notes || "No additional notes."}
                        </dd>
                      </div>
                    </dl>

                    {(booking.status === "PENDING" ||
                      booking.status === "COMPLETED") && (
                      <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                        {booking.status === "PENDING" && (
                          <Button
                            variant="outline"
                            className="text-error"
                            onClick={() => setCancelTarget(booking)}
                            disabled={cancellingId === booking.id}
                          >
                            {cancellingId === booking.id
                              ? "Cancelling…"
                              : "Cancel booking"}
                          </Button>
                        )}

                        {booking.status === "COMPLETED" &&
                          (existingReview ? (
                            <Badge variant="success" className="gap-1.5 py-2">
                              <Star
                                className="h-3.5 w-3.5"
                                fill="currentColor"
                                aria-hidden="true"
                              />
                              Review submitted · {existingReview.rating}/5
                            </Badge>
                          ) : (
                            <Button onClick={() => openReviewForm(booking)}>
                              <Star className="h-4 w-4" aria-hidden="true" />
                              Write a review
                            </Button>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancel confirmation */}
      <Modal
        open={cancelTarget !== null}
        onClose={() => {
          if (cancellingId) return;
          setCancelTarget(null);
        }}
        title="Cancel this booking?"
        description="This will cancel your appointment. You can book the service again later."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCancelTarget(null)}
              disabled={cancellingId !== null}
            >
              Keep booking
            </Button>
            <Button
              variant="danger"
              loading={cancellingId !== null}
              onClick={() => cancelTarget && cancelBooking(cancelTarget.id)}
            >
              Cancel booking
            </Button>
          </>
        }
      >
        {cancelTarget && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {cancelTarget.service.title}
            </span>{" "}
            on {formatDate(cancelTarget.bookingDate)} at{" "}
            {formatTime(cancelTarget.bookingDate)}.
          </p>
        )}
      </Modal>

      {/* Review modal */}
      <Modal
        open={selectedBooking !== null}
        onClose={closeReviewForm}
        title="Write a review"
        description={selectedBooking?.service.title}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeReviewForm}
              disabled={submittingReview}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="review-form"
              loading={submittingReview}
              disabled={rating === 0}
            >
              Submit review
            </Button>
          </>
        }
      >
        <form id="review-form" onSubmit={submitReview} className="space-y-6">
          <div>
            <p className="text-sm font-medium text-foreground">
              How would you rate this service?
            </p>
            <div
              className="mt-3 flex items-center gap-1"
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    aria-label={`Rate ${star} out of 5 stars`}
                    className="rounded-md p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={cn(
                        "h-7 w-7",
                        active ? "text-warning" : "text-muted-foreground/40",
                      )}
                      fill={active ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {rating === 0 ? "No rating selected." : `${rating} out of 5 stars`}
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="review-comment"
              className="text-sm font-medium text-foreground"
            >
              Your feedback{" "}
              <span className="text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={1000}
              rows={5}
              placeholder="Share what worked well and what could be improved…"
              className="w-full resize-none rounded-lg border border-input bg-surface px-3.5 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/25"
            />
            <p className="text-right text-xs text-muted-foreground">
              {comment.length}/1000
            </p>
          </div>

          {reviewError && <Alert variant="error">{reviewError}</Alert>}
        </form>
      </Modal>
    </DashboardShell>
  );
}
