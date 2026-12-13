import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Bug,
  CalendarCheck,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  Dumbbell,
  Droplets,
  GraduationCap,
  PartyPopper,
  Scissors,
  Search,
  Sparkles,
  Star,
  Store,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { HeroIllustration } from "@/components/hero-illustration";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const categories = [
  { name: "Home Cleaning", icon: Sparkles },
  { name: "Plumbing", icon: Droplets },
  { name: "Electrical", icon: Zap },
  { name: "Beauty & Salon", icon: Scissors },
  { name: "Appliance Repair", icon: Wrench },
  { name: "Photography", icon: Camera },
  { name: "Fitness & Yoga", icon: Dumbbell },
  { name: "Tutoring", icon: GraduationCap },
  { name: "Pest Control", icon: Bug },
  { name: "Event Services", icon: PartyPopper },
];

const trustSignals = [
  {
    icon: BadgeCheck,
    title: "Real provider listings",
    description: "Every service is published by a provider with its own pricing and duration.",
  },
  {
    icon: Wallet,
    title: "Transparent pricing",
    description: "See the exact price and duration before you confirm any appointment.",
  },
  {
    icon: CalendarCheck,
    title: "Flexible scheduling",
    description: "Pick the date and time that suits you, and change plans when you need to.",
  },
  {
    icon: Bell,
    title: "Booking updates",
    description: "Follow every status change from pending to confirmed to completed.",
  },
];

const steps = [
  {
    icon: Search,
    title: "Find the right service",
    description:
      "Browse categories and compare providers by description, duration and price.",
  },
  {
    icon: CalendarCheck,
    title: "Choose a time that works",
    description:
      "Select an appointment date and time, add any instructions, then confirm.",
  },
  {
    icon: CheckCircle2,
    title: "Book with confidence",
    description:
      "Track your booking as the provider confirms and completes the service.",
  },
];

const customerBenefits = [
  {
    icon: Search,
    title: "One place to compare",
    description: "Search every category and shortlist services before you decide.",
  },
  {
    icon: Clock,
    title: "Schedule around your day",
    description: "Book the slots that fit your routine instead of the other way round.",
  },
  {
    icon: CreditCard,
    title: "A clear checkout",
    description: "Review a full price breakdown before completing your booking.",
  },
  {
    icon: Star,
    title: "Share honest feedback",
    description: "Rate completed services so the next booking is even easier.",
  },
];

const providerBenefits = [
  {
    icon: Store,
    title: "Publish your services",
    description: "List what you offer with your own pricing, duration and location.",
  },
  {
    icon: CalendarCheck,
    title: "Manage every request",
    description: "Confirm, reschedule and complete bookings from one dashboard.",
  },
  {
    icon: Wallet,
    title: "Track your earnings",
    description: "See completed bookings and earnings that come from real activity.",
  },
  {
    icon: Star,
    title: "Build your reputation",
    description: "Collect reviews from customers after every completed service.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-gradient-to-b from-surface-muted via-background to-background" />
            <div className="absolute -top-32 right-[-12%] h-[30rem] w-[30rem] rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute left-[-12%] top-1/4 h-80 w-80 rounded-full bg-secondary/10 blur-3xl" />
            <div className="absolute bottom-[-25%] left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-warning/5 blur-3xl" />
          </div>

          <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-24">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3.5 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Service booking, made straightforward
              </span>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[3.75rem]">
                Book trusted services.
                <span className="mt-1 block text-primary">Make more time for life.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Find skilled professionals, compare services and schedule
                appointments with confidence. BookEase keeps everyday service
                booking clear from the first search to a confirmed appointment.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/customer/services"
                  className={cn(buttonVariants({ size: "lg" }))}
                >
                  Explore services
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
                >
                  Become a provider
                </Link>
              </div>

              <form action="/customer/services" method="get" className="mt-9 max-w-xl">
                <label htmlFor="hero-search" className="sr-only">
                  Search for a service
                </label>
                <div className="flex items-center gap-2 rounded-full border border-border bg-surface p-1.5 pl-4 shadow-sm transition-shadow focus-within:border-primary/40 focus-within:shadow-md">
                  <Search
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    name="search"
                    type="search"
                    placeholder="Search for a service, e.g. home cleaning"
                    className="h-9 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  />
                  <button
                    type="submit"
                    className={cn(
                      buttonVariants({ size: "md" }),
                      "shrink-0 rounded-full",
                    )}
                  >
                    Search
                  </button>
                </div>
                <p className="mt-2.5 pl-1 text-xs text-muted-foreground">
                  Popular: home cleaning, plumbing, electrical, beauty and salon
                </p>
              </form>
            </div>

            {/* Hero visual */}
            <div className="relative animate-fade-up">
              <HeroIllustration />

              <div className="absolute left-3 top-6 sm:-left-5 sm:top-10">
                <div className="flex items-center gap-3 rounded-xl border border-border bg-card/95 px-3.5 py-3 shadow-lg backdrop-blur">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-foreground">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Booking confirmed
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Provider accepted the slot
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute bottom-6 right-3 sm:-right-5 sm:bottom-10">
                <div className="flex items-center gap-3 rounded-xl border border-border bg-card/95 px-3.5 py-3 shadow-lg backdrop-blur">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-foreground">
                    <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Upcoming appointment
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Reminder set for the visit
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trust signals */}
        <section className="border-b border-border bg-surface-muted">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
            {trustSignals.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-primary shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">
                Categories
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Find the right professional for the job
              </h2>
              <p className="mt-4 text-muted-foreground">
                From home repairs to personal services, BookEase covers the
                everyday tasks you would rather hand over.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {categories.map((category) => {
                const Icon = category.icon;
                return (
                  <Link
                    key={category.name}
                    href="/customer/services"
                    className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      {category.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-y border-border bg-surface-muted py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">
                How it works
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Three steps to a booked appointment
              </h2>
              <p className="mt-4 text-muted-foreground">
                BookEase keeps the booking process short, clear and predictable.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} className="p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-semibold text-muted-foreground">
                        Step {index + 1}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-foreground">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Customer benefits */}
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-start">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-primary">
                  For customers
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Booking help should feel effortless
                </h2>
                <p className="mt-4 text-muted-foreground">
                  Everything you need to compare providers, choose a time and
                  keep track of what you have booked.
                </p>
                <Link
                  href="/customer/services"
                  className={cn(buttonVariants({ size: "lg" }), "mt-8")}
                >
                  Explore services
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {customerBenefits.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <Card key={benefit.title} className="p-5">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 text-base font-semibold text-foreground">
                        {benefit.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {benefit.description}
                      </p>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Provider benefits */}
        <section
          id="for-providers"
          className="scroll-mt-20 border-y border-border bg-surface-muted py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-start">
              <div className="grid gap-4 sm:grid-cols-2">
                {providerBenefits.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <Card key={benefit.title} className="p-5">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 text-base font-semibold text-foreground">
                        {benefit.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {benefit.description}
                      </p>
                    </Card>
                  );
                })}
              </div>

              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-primary">
                  For providers
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Run your service business in one place
                </h2>
                <p className="mt-4 text-muted-foreground">
                  Publish your services, respond to booking requests and manage
                  your schedule with a workspace built for providers.
                </p>
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ size: "lg" }), "mt-8")}
                >
                  Create a provider account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="overflow-hidden rounded-2xl border border-border bg-surface-muted px-6 py-12 text-center sm:px-12 sm:py-16">
              <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Ready to book your next service?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                Create a free account to compare providers, schedule
                appointments and keep every booking in one place.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link
                  href="/signup"
                  className={cn(buttonVariants({ size: "lg" }))}
                >
                  Get started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
                >
                  I already have an account
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
