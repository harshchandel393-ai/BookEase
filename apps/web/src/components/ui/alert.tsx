import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "error";

const config: Record<
  AlertVariant,
  { classes: string; icon: LucideIcon; iconClass: string }
> = {
  info: {
    classes: "border-info/30 bg-info-soft text-info-foreground",
    icon: Info,
    iconClass: "text-info",
  },
  success: {
    classes: "border-success/30 bg-success-soft text-success-foreground",
    icon: CheckCircle2,
    iconClass: "text-success",
  },
  warning: {
    classes: "border-warning/30 bg-warning-soft text-warning-foreground",
    icon: AlertTriangle,
    iconClass: "text-warning",
  },
  error: {
    classes: "border-error/30 bg-error-soft text-error-foreground",
    icon: XCircle,
    iconClass: "text-error",
  },
};

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children?: ReactNode;
  className?: string;
  role?: string;
  action?: ReactNode;
}

export function Alert({
  variant = "info",
  title,
  children,
  className,
  role,
  action,
}: AlertProps) {
  const { classes, icon: Icon, iconClass } = config[variant];

  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        classes,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", iconClass)} aria-hidden="true" />
      <div className="flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-[0.9rem] leading-relaxed">{children}</div>}
      </div>
      {action}
    </div>
  );
}
