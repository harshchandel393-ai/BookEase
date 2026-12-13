"use client";

import { useState } from "react";
import Image from "next/image";
import { LogoMark } from "@/components/logo";

/**
 * The landing-page hero visual.
 *
 * Renders the persistent local illustration at /images/bookease-hero.png with
 * Next.js Image and degrades gracefully to a branded panel if the asset ever
 * fails to load, so visitors never see a broken image or placeholder text.
 */
export function HeroIllustration() {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-border/70 bg-surface-muted shadow-2xl sm:aspect-[4/3] lg:aspect-[4/5]">
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-primary-soft via-surface-muted to-surface px-10 text-center">
          <LogoMark className="h-12 w-12" />
          <p className="max-w-xs text-sm font-medium text-muted-foreground">
            Trusted home services, booked in minutes.
          </p>
        </div>
      ) : (
        <Image
          src="/images/bookease-hero.png"
          alt="A professional service provider in a blue uniform in a bright, modern living room with a sofa, plant and window"
          fill
          priority
          sizes="(min-width: 1024px) 40rem, 100vw"
          className="object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
