"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * App-wide React Query provider.
 *
 * The QueryClient is created with useState so each browser session gets a
 * stable client instance across re-renders (and hot reloads). Defaults are
 * tuned for this app:
 *  - retry: 1            — one automatic retry, then surface the error
 *  - staleTime: 30s      — brief freshness window so step-back navigation
 *                          doesn't refetch what we just fetched
 *  - refetchOnWindowFocus: false — this is a booking app, not a feed;
 *                          avoid surprise refetches when the tab regains focus
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 30 * 1000,
            gcTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
