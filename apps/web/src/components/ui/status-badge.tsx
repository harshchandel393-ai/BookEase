import { Badge, type BadgeVariant } from "@/components/ui/badge";

type StatusConfig = {
  label: string;
  variant: BadgeVariant;
};

const BOOKING_STATUS: Record<string, StatusConfig> = {
  AWAITING_PAYMENT: { label: "Awaiting payment", variant: "warning" },
  PENDING: { label: "Pending", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  COMPLETED: { label: "Completed", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "error" },
};

const PAYMENT_STATUS: Record<string, StatusConfig> = {
  CREATED: { label: "Created", variant: "neutral" },
  PENDING: { label: "Payment pending", variant: "warning" },
  SUCCESS: { label: "Paid", variant: "success" },
  FAILED: { label: "Failed", variant: "error" },
  REFUNDED: { label: "Refunded", variant: "neutral" },
};

export function bookingStatusLabel(status: string): string {
  return BOOKING_STATUS[status]?.label ?? status;
}

export function BookingStatusBadge({ status }: { status: string }) {
  const config = BOOKING_STATUS[status] ?? {
    label: status,
    variant: "neutral" as BadgeVariant,
  };

  return <Badge variant={config.variant}>{config.label}</Badge>;
}

export function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS[status]?.label ?? status;
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const config = PAYMENT_STATUS[status] ?? {
    label: status,
    variant: "neutral" as BadgeVariant,
  };

  return <Badge variant={config.variant}>{config.label}</Badge>;
}
