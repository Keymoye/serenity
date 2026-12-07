"use client"
import { useEffect } from "react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en">
      <body>
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 font-sans text-center p-6">
          <h1 className="text-2xl font-semibold">
            Something went wrong
          </h1>
          <p className="text-sm text-slate-500">
            A critical error occurred.
          </p>
          <button
            onClick={reset}
            className="bg-slate-900 text-white rounded-full px-5 py-2 text-sm cursor-pointer hover:bg-slate-800 transition-colors"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  )
}
