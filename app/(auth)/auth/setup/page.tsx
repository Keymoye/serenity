"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";

function AuthSetupContent() {
  const pushToast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [retrying, setRetrying] = useState(false);

  const next = searchParams.get("next") ?? "/dashboard";

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ next }),
      });
      if (res.ok) {
        pushToast("success", "Profile created. Redirecting…");
        router.push(next);
      } else {
        const { error } = await res.json();
        pushToast("error", error ?? "Failed to create profile. Please try again.");
      }
    } catch {
      pushToast("error", "Network error. Please try again.");
    } finally {
      setRetrying(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
          <div className="text-center mb-6">
            <svg
              className="mx-auto h-12 w-12 text-sky-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <h1 className="mt-4 text-2xl font-semibold text-slate-900">
              Complete Your Profile
            </h1>
            <p className="mt-2 text-slate-600">
              We need to create your profile before you can continue.
              This usually happens automatically, but something went wrong.
            </p>
          </div>

          <div className="space-y-4">
            <Button
              onClick={handleRetry}
              disabled={retrying}
              className="w-full"
              aria-busy={retrying}
            >
              {retrying ? (
                <>
                  <div className="mr-2 flex items-center justify-center">
                    <Spinner size={4} />
                  </div>
                  Creating profile…
                </>
              ) : (
                "Retry Profile Creation"
              )}
            </Button>

            <p className="text-sm text-slate-500 text-center">
              If this keeps failing, please{" "}
              <a
                href="/auth/login?error=profile_setup_failed"
                className="text-sky-600 hover:underline"
              >
                sign out and sign in again
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function AuthSetupPage() {
  return (
    <Suspense fallback={null}>
      <AuthSetupContent />
    </Suspense>
  );
}