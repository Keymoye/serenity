"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { logger } from "@/lib/utils/logger";
import { postJson } from "@/lib/utils/api";
import { Spinner } from "@/components/ui/Spinner";
import { broadcastSignOut, subscribeToAuthSync } from "@/lib/utils/authSync";

export function LogoutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogout = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      await postJson("/api/auth/logout", {});
      // Notify all other open tabs that the session has ended so they can
      // redirect their users to login as well.
      broadcastSignOut();
    } catch (err: unknown) {
      logger.error("Logout API returned non-OK status", err);
    } finally {
      setIsSubmitting(false);
      router.push("/auth/login");
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isSubmitting}
      className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 flex items-center gap-2"
    >
      {isSubmitting ? (
        <>
          <Spinner size={4} /> Logging out...
        </>
      ) : (
        "Logout"
      )}
    </button>
  );
}

/**
 * Cross-tab auth listener. Mounted once in the root layout so every tab
 * reacts when another tab signs the user out (or in).
 *
 * On sign-out from another tab: clear any persisted booking context and
 * redirect to login. On sign-in: refresh the page so server components
 * re-resolve the session.
 */
export function CrossTabAuthSync() {
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = subscribeToAuthSync(({ type, timestamp }) => {
      if (type === "sign-out") {
        // Clear persisted booking context so a half-completed booking
        // doesn't leak across sessions in this tab.
        try {
          sessionStorage.removeItem("serenity:booking:context");
          sessionStorage.removeItem("pendingServiceId");
        } catch {
          // ignore
        }
        router.push("/auth/login");
        router.refresh();
      } else if (type === "sign-in") {
        // Another tab signed in — refresh so this tab's server components
        // re-resolve the current user.
        router.refresh();
      }
    });
    return unsubscribe;
  }, [router]);

  return null;
}

