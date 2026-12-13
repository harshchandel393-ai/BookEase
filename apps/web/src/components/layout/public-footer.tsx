import Link from "next/link";
import { Logo } from "@/components/logo";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Explore services", href: "/customer/services" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Categories", href: "/#categories" },
    ],
  },
  {
    title: "For providers",
    links: [
      { label: "Become a provider", href: "/signup" },
      { label: "Provider dashboard", href: "/provider/dashboard" },
      { label: "Why BookEase", href: "/#for-providers" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Create account", href: "/signup" },
      { label: "My bookings", href: "/customer/bookings" },
    ],
  },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface-muted">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              BookEase connects people with trusted local professionals and
              makes scheduling a service as simple as choosing a time.
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-foreground">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} BookEase. All rights reserved.</p>
          <p>Prices shown in Indian Rupees (INR).</p>
        </div>
      </div>
    </footer>
  );
}
