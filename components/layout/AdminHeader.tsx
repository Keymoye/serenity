"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useRef } from "react"
import { useFocusTrap } from "@/components/ui/useFocusTrap"
import { NavLinks } from "@/components/layout/AdminSidebar"

export function AdminHeader() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement>(null)

  useFocusTrap({ active: mobileOpen, containerRef: drawerRef, onEscape: () => setMobileOpen(false) })

  return (
    <>
      {/* Sticky admin header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-semibold text-slate-800 tracking-tight">
            Admin
          </span>
          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900 transition-colors"
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/20 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
          className="fixed top-0 left-0 z-50 h-full w-64 bg-white shadow-xl flex flex-col md:hidden"
        >
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <span className="font-semibold text-slate-800">Admin Panel</span>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2 text-slate-500 hover:text-slate-700"
              aria-label="Close navigation"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
          <div className="p-3 border-t border-slate-100">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-700 transition-colors"
            >
              ← Back to site
            </Link>
          </div>
        </div>
      )}
    </>
  )
}
