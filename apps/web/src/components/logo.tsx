import { cn } from "@/lib/utils";

type LogoMarkProps = {
  className?: string;
  /** Rendered without the gradient background, using the current text colour. */
  plain?: boolean;
};

/**
 * The BookEase symbol: a booking calendar with a confirmation check, drawn as a
 * crisp geometric mark so it stays legible at small sizes and in both themes.
 */
export function LogoMark({ className, plain = false }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="BookEase"
      className={cn("h-8 w-8", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient
          id="be-mark-gradient"
          x1="0"
          y1="0"
          x2="32"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#3b82f6" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>

      {!plain && (
        <rect width="32" height="32" rx="9" fill="url(#be-mark-gradient)" />
      )}

      <g
        stroke={plain ? "currentColor" : "#ffffff"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        opacity={plain ? 1 : 0.95}
      >
        <rect x="7.5" y="9" width="17" height="15.5" rx="3.2" />
        <path d="M7.5 14.2h17" />
        <path d="M12 6.6v3.1" />
        <path d="M20 6.6v3.1" />
        <path d="M12.2 18.3l2.6 2.6 4.9-5" strokeWidth="2.3" />
      </g>
    </svg>
  );
}

type LogoProps = {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  /** Hide the wordmark and render only the symbol. */
  markOnly?: boolean;
};

export function Logo({
  className,
  markClassName,
  wordmarkClassName,
  markOnly = false,
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      {!markOnly && (
        <span
          className={cn(
            "text-[1.35rem] font-semibold leading-none tracking-tight text-foreground",
            wordmarkClassName,
          )}
        >
          Book<span className="text-primary">Ease</span>
        </span>
      )}
    </span>
  );
}
