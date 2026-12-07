"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/utils/format";
import { Button } from "@/components/ui/Button";

export type ServiceSummary = {
  id: string;
  name: string;
  category: string | null;
  duration_minutes: number | null;
  price: number | null;
  description: string | null;
  first_image_url: string | null;
};

interface ServiceCardProps {
  service: ServiceSummary;
  href: string;
}

export function ServiceCard({ service, href }: ServiceCardProps) {
  const router = useRouter();
  const { name, category, duration_minutes, price, first_image_url } = service;
  const handleBook = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    router.push(href);
  };

  return (
    <a
      href={href}
      aria-label={`Book ${name}`}
      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      onClick={handleBook}
    >
      <div className="relative h-40 w-full bg-slate-100">
        {first_image_url ? (
          <div className="relative w-full h-full">
            <Image
              src={first_image_url}
              alt={name}
              fill
              className="object-cover"
            />
          </div>
        ) : (
          <div 
            className="flex h-full w-full items-center justify-center text-xs text-slate-500"
            role="img"
            aria-label={`No image available for ${name}`}
          >
            <span aria-hidden="true">No image</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-sm font-semibold text-slate-900">
            {name}
          </h3>
          {price != null && (
            <span className="whitespace-nowrap text-sm font-semibold text-slate-900">
              {formatPrice(price)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-1">
            {category && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                {category}
              </span>
            )}
          </div>
          {duration_minutes != null && (
            <span>{duration_minutes} min</span>
          )}
        </div>

        <Button size="sm" variant="primary" className="mt-2 w-full" onClick={handleBook}>
          Book now
        </Button>
      </div>
    </a>
  );
}
