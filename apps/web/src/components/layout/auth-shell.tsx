import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarCheck, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const highlights = [
  {
    icon: CalendarCheck,
    title: "Schedule in a few taps",
    description: "Choose a service, pick a time and confirm your appointment.",
  },
  {
    icon: ShieldCheck,
    title: "Stay in control",
    description: "Track every booking and manage your account from one place.",
  },
  {
    icon: Sparkles,
    title: "Built for both sides",
    description: "Customers book services while providers manage their business.",
  },
];

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between border-r border-border bg-surface-muted p-10 lg:flex">
        <Link href="/" aria-label="BookEase home">
          <Logo />
        </Link>

        <div className="max-w-sm">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground">
            Everything you need to book with confidence.
          </h2>
          <ul className="mt-8 space-y-5">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-primary shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} BookEase. All rights reserved.
        </p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col">
        <div className="flex items-center justify-between p-5 sm:p-6">
          <Link
            href="/"
            aria-label="BookEase home"
            className="lg:invisible lg:pointer-events-none"
          >
            <Logo />
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-start justify-center px-4 pb-12 sm:px-6">
          <div className="w-full max-w-md">
            <header className="mb-8">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {title}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </header>

            {children}

            {footer && <div className="mt-6">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}
