"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  CalendarClock,
  CircleCheck,
  CreditCard,
  Info,
  ShieldCheck,
  XCircle,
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
import { Field, Input, Textarea } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { API_URL, formatCurrency } from "@/lib/api";

type Service = {
  id: string;
  title: string;
  description: string;
  price: number;
  duration: number;
  location: string;
  category?: {
    name: string;
  };
  provider?: {
    name: string;
  };
};

type MockOrder = {
  id: string;
  amount: number;
  currency: string;
};

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();
  const serviceId = params.id as string;

  const [service, setService] = useState<Service | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paymentVerifying, setPaymentVerifying] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [bookingId, setBookingId] = useState("");
  const [mockOrder, setMockOrder] = useState<MockOrder | null>(null);

  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    async function loadService() {
      try {
        const token = localStorage.getItem("bookease_token");

        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(
          `${API_URL}/api/customer/services/${serviceId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load service.");
        }

        setService(data.service);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong.",
        );
      } finally {
        setLoading(false);
      }
    }

    if (serviceId) {
      loadService();
    }
  }, [serviceId, router]);

  async function handleBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!date || !time) {
      setError("Please select an appointment date and time.");
      return;
    }

    const selectedDate = new Date(`${date}T${time}:00`);

    if (selectedDate <= new Date()) {
      setError("Please select a future appointment date and time.");
      return;
    }

    try {
      setSubmitting(true);

      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      // STEP 1: CREATE BOOKING
      const bookingResponse = await fetch(`${API_URL}/api/customer/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          serviceId,
          bookingDate: selectedDate.toISOString(),
          notes,
        }),
      });

      const bookingData = await bookingResponse.json();

      if (!bookingResponse.ok) {
        throw new Error(
          bookingData.message || "Booking could not be created.",
        );
      }

      const newBookingId = bookingData.booking?.id;

      if (!newBookingId) {
        throw new Error(
          "Booking was created but booking ID was not returned.",
        );
      }

      setBookingId(newBookingId);

      // STEP 2: CREATE MOCK PAYMENT ORDER
      const orderResponse = await fetch(`${API_URL}/api/payments/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookingId: newBookingId,
        }),
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          orderData.message || "Unable to create payment order.",
        );
      }

      if (
        orderData.mode !== "MOCK" ||
        !orderData.order?.id ||
        !orderData.order?.amount
      ) {
        throw new Error("Invalid mock payment order response.");
      }

      setMockOrder(orderData.order);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  // STEP 3: SIMULATE PAYMENT RESULT
  async function handleMockPayment(paymentResult: "SUCCESS" | "FAILED") {
    if (!mockOrder || !bookingId) {
      setError("Payment order not found. Please try booking again.");
      return;
    }

    setError("");
    setPaymentVerifying(true);

    try {
      const token = localStorage.getItem("bookease_token");

      if (!token) {
        router.push("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/payments/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mockOrderId: mockOrder.id,
          paymentResult,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Payment verification failed.");
      }

      if (paymentResult === "SUCCESS") {
        setSuccess(true);
        setMockOrder(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Payment could not be processed.",
      );
    } finally {
      setPaymentVerifying(false);
    }
  }

  if (loading) {
    return (
      <DashboardShell role="CUSTOMER" navItems={customerNav}>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardContent className="space-y-4 p-6">
              <div className="h-5 w-40 animate-pulse rounded bg-surface-subtle" />
              <div className="h-11 w-full animate-pulse rounded bg-surface-subtle" />
              <div className="h-11 w-full animate-pulse rounded bg-surface-subtle" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-4 p-6">
              <div className="h-5 w-32 animate-pulse rounded bg-surface-subtle" />
              <div className="h-9 w-24 animate-pulse rounded bg-surface-subtle" />
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    );
  }

  if (!service) {
    return (
      <DashboardShell role="CUSTOMER" navItems={customerNav}>
        <Alert variant="error" title="Service not available">
          {error || "This service could not be loaded."}
        </Alert>
        <Button
          className="mt-4"
          onClick={() => router.push("/customer/services")}
        >
          Explore services
        </Button>
      </DashboardShell>
    );
  }

  if (success) {
    return (
      <DashboardShell role="CUSTOMER" navItems={customerNav}>
        <div className="mx-auto max-w-lg">
          <Card>
            <CardContent className="flex flex-col items-center p-8 text-center sm:p-10">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
                <CircleCheck className="h-7 w-7" aria-hidden="true" />
              </span>

              <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
                Booking confirmed
              </h1>

              <p className="mt-3 text-sm text-muted-foreground">
                Your booking has been created and your DEMO MODE payment was
                successful. It is now awaiting provider confirmation.
              </p>

              <p className="mt-4 font-medium text-foreground">
                {service.title}
              </p>

              <div className="mt-5 w-full">
                <Alert variant="info" title="DEMO MODE">
                  No real payment was processed and no money was charged.
                </Alert>
              </div>

              <Button
                size="lg"
                className="mt-6 w-full"
                onClick={() => router.push("/customer/bookings")}
              >
                View my bookings
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardShell>
    );
  }

  const summary = (
    <Card>
      <CardHeader>
        <CardTitle>Booking summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <h3 className="font-semibold text-foreground">{service.title}</h3>
          <p className="mt-1 line-clamp-3 text-sm leading-6 text-muted-foreground">
            {service.description}
          </p>
        </div>

        <dl className="space-y-3 border-t border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Provider</dt>
            <dd className="text-right font-medium text-foreground">
              {service.provider?.name || "Service provider"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Category</dt>
            <dd className="font-medium text-foreground">
              {service.category?.name || "Service"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Duration</dt>
            <dd className="font-medium text-foreground">
              {service.duration} minutes
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Location</dt>
            <dd className="text-right font-medium text-foreground">
              {service.location || "Not specified"}
            </dd>
          </div>
        </dl>

        <div className="border-t border-border pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">Total price</span>
            <span className="text-2xl font-semibold text-foreground">
              {formatCurrency(service.price)}
            </span>
          </div>
        </div>

        <p className="text-xs leading-5 text-muted-foreground">
          Checkout runs in DEMO MODE. No real payment gateway is connected — no
          real payment is processed and no money is charged.
        </p>
      </CardContent>
    </Card>
  );

  return (
    <DashboardShell role="CUSTOMER" navItems={customerNav}>
      <PageHeader
        eyebrow="New booking"
        title="Book this service"
        description="Choose an appointment time, review the details and confirm."
        actions={
          <Button variant="ghost" onClick={() => router.back()}>
            Back to service
          </Button>
        }
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {!mockOrder ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarClock className="h-4.5 w-4.5 text-muted-foreground" aria-hidden="true" />
                  Appointment details
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Choose when you would like the service.
                </p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleBooking} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Appointment date" htmlFor="date" required>
                      <Input
                        id="date"
                        type="date"
                        min={today}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        required
                      />
                    </Field>

                    <Field label="Appointment time" htmlFor="time" required>
                      <Input
                        id="time"
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        required
                      />
                    </Field>
                  </div>

                  <Field
                    label="Additional instructions"
                    htmlFor="notes"
                    hint="Optional — anything the provider should know."
                  >
                    <Textarea
                      id="notes"
                      rows={4}
                      maxLength={1000}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add access details, preferences or notes…"
                    />
                    <p className="text-right text-xs text-muted-foreground">
                      {notes.length}/1000
                    </p>
                  </Field>

                  {error && <Alert variant="error">{error}</Alert>}

                  <Button
                    type="submit"
                    size="lg"
                    loading={submitting}
                    className="w-full"
                  >
                    {submitting
                      ? "Preparing payment…"
                      : `Continue to payment · ${formatCurrency(service.price)}`}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-4.5 w-4.5 text-muted-foreground" aria-hidden="true" />
                  Demo checkout
                  <Badge variant="warning">DEMO MODE</Badge>
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Choose a simulated payment result to complete the booking.
                </p>
              </CardHeader>
              <CardContent className="space-y-5">
                <Alert variant="warning" title="DEMO MODE — no real payment">
                  No real payment gateway is connected. No real payment is
                  processed and no money is charged at any point.
                </Alert>

                <dl className="rounded-lg border border-border bg-surface-muted p-5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Service</dt>
                    <dd className="text-right font-medium text-foreground">
                      {service.title}
                    </dd>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Amount</dt>
                    <dd className="text-xl font-semibold text-foreground">
                      {formatCurrency(mockOrder.amount / 100)}
                    </dd>
                  </div>
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="break-all text-xs text-muted-foreground">
                      Order ID: {mockOrder.id}
                    </p>
                  </div>
                </dl>

                {error && <Alert variant="error">{error}</Alert>}

                {paymentVerifying && (
                  <Alert variant="info">Processing simulated payment…</Alert>
                )}

                <div className="space-y-3">
                  <Button
                    type="button"
                    size="lg"
                    variant="success"
                    className="w-full"
                    disabled={paymentVerifying}
                    onClick={() => handleMockPayment("SUCCESS")}
                  >
                    <CircleCheck className="h-4.5 w-4.5" aria-hidden="true" />
                    {paymentVerifying
                      ? "Processing…"
                      : "Simulate successful payment"}
                  </Button>

                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    className="w-full text-error"
                    disabled={paymentVerifying}
                    onClick={() => handleMockPayment("FAILED")}
                  >
                    <XCircle className="h-4.5 w-4.5" aria-hidden="true" />
                    Simulate failed payment
                  </Button>
                </div>

                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  DEMO MODE · No real payment is processed and no money is
                  charged.
                </p>
              </CardContent>
            </Card>
          )}

          <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {clearAuthNote}
          </p>
        </div>

        <aside>{summary}</aside>
      </div>
    </DashboardShell>
  );
}

const clearAuthNote =
  "Your booking is created first, then a simulated payment order is generated so you can test the complete flow end to end.";
