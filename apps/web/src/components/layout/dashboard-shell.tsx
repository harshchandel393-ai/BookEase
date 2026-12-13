"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarCheck,
  Compass,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  ShieldCheck,
  Star,
  UserRound,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { clearAuth, getStoredUser, initials, type StoredUser } from "@/lib/api";
import { cn } from "@/lib/utils";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const customerNav: NavItem[] = [
  { label: "Dashboard", href: "/customer/dashboard", icon: LayoutDashboard },
  { label: "Explore services", href: "/customer/services", icon: Compass },
  { label: "My bookings", href: "/customer/bookings", icon: CalendarCheck },
  { label: "Favorites", href: "/customer/favorites", icon: Heart },
  { label: "Profile", href: "/customer/profile", icon: UserRound },
];

export const providerNav: NavItem[] = [
  { label: "Dashboard", href: "/provider/dashboard", icon: LayoutDashboard },
  { label: "Bookings", href: "/provider/bookings", icon: CalendarCheck },
  { label: "My services", href: "/provider/services", icon: Wrench },
  { label: "Reviews", href: "/provider/reviews", icon: Star },
  { label: "Profile", href: "/provider/profile", icon: UserRound },
];

export const adminNav: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Services", href: "/admin/services", icon: Wrench },
  { label: "Bookings", href: "/admin/bookings", icon: CalendarCheck },
  { label: "Reviews", href: "/admin/reviews", icon: Star },
  { label: "Activity logs", href: "/admin/activity-logs", icon: ScrollText },
];

const roleLabels: Record<string, string> = {
  CUSTOMER: "Customer workspace",
  PROVIDER: "Provider workspace",
  ADMIN: "Admin console",
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardShell({
  role,
  navItems,
  children,
}: {
  role: "CUSTOMER" | "PROVIDER" | "ADMIN";
  navItems: NavItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function handleLogout() {
    clearAuth();
    router.replace("/login");
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {navItems.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary-soft text-primary-soft-foreground"
                : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-4.5 w-4.5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const sidebarInner = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-16 items-center border-b border-border px-5">
        <Link href="/" aria-label="BookEase home">
          <span className="inline-flex items-center gap-2.5">
            <LogoMark className="h-7 w-7" />
            <span className="text-lg font-semibold tracking-tight text-foreground">
              Book<span className="text-primary">Ease</span>
            </span>
          </span>
        </Link>
      </div>

      <div className="border-b border-border px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {roleLabels[role]}
        </p>
      </div>

      {nav}

      <div className="border-t border-border p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
        >
          <Compass className="h-4.5 w-4.5" aria-hidden="true" />
          Back to site
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-muted">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border lg:block">
        {sidebarInner}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 h-full w-72 max-w-[80vw] border-r border-border"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
              {sidebarInner}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:text-foreground lg:hidden"
              >
                <Menu className="h-4.5 w-4.5" aria-hidden="true" />
              </button>

              <div className="hidden items-center gap-2 text-sm text-muted-foreground lg:flex">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{roleLabels[role]}</span>
              </div>

              <span className="text-sm font-semibold text-foreground lg:hidden">
                {roleLabels[role]}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <ThemeToggle />

              <div className="hidden items-center gap-2.5 sm:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary-soft-foreground">
                  {initials(user?.name)}
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-foreground">
                    {user?.name || "Signed in"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {user?.email || ""}
                  </p>
                </div>
              </div>

              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
