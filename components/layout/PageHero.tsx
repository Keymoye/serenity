"use client";

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from "@/components/ui/Button";

interface PageHeroProps {
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageSrc?: string;
}

export function PageHero({ title, subtitle, ctaLabel, ctaHref, imageSrc }: PageHeroProps) {
  const router = useRouter();

  const handleBookingCta = () => {
    if (!ctaHref) return;
    router.push(ctaHref);
  };
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-50 to-stone-50">
      <div className="mx-auto max-w-wide px-4 py-16">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-semibold text-spa-charcoal md:text-4xl">{title}</h1>
            {subtitle && <p className="text-sm text-stone-700">{subtitle}</p>}
            {ctaLabel && ctaHref && (
              <Button onClick={handleBookingCta}>{ctaLabel}</Button>
            )}
          </div>
          <div className="hidden items-center justify-center md:flex">
            {imageSrc ? (
              <div className="relative h-48 w-full max-w-sm">
                <Image src={imageSrc} alt={title} fill className="object-cover rounded-xl" />
              </div>
            ) : (
              <div className="aspect-video w-full max-w-sm rounded-xl bg-stone-100" />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
