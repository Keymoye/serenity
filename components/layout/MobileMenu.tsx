"use client"

import { useState, useRef, useEffect } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogoutButton } from "./LogoutButton"
import { useFocusTrap } from "@/components/ui/useFocusTrap"

export function MobileMenu({
  isLoggedIn,
  isAdmin,
}: {
  isLoggedIn: boolean;
  isAdmin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useFocusTrap({
    active: open,
    containerRef: drawerRef,
    onEscape: () => setOpen(false),
  });

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const close = () => setOpen(false);

  const pathname = usePathname();

  return (
    <>
      <button
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label="Open menu"
        className="p-2 text-stone-900 rounded-md hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {open && createPortal(
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
            className="fixed top-0 right-0 z-50 h-full w-72 bg-white shadow-xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">Menu</h2>
            </div>
            <nav className="flex-1 overflow-y-auto">
              <a
                href="/services"
                className={`block px-4 py-3 text-sm ${pathname === "/services" ? "bg-slate-100 text-slate-900 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-100 hover:text-sky-700"}`}
                onClick={close}
              >
                Services
              </a>
              <a
                href="/about"
                className={`block px-4 py-3 text-sm ${pathname === "/about" ? "bg-slate-100 text-slate-900 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-100 hover:text-sky-700"}`}
                onClick={close}
              >
                About
              </a>
              <a
                href="/contact"
                className={`block px-4 py-3 text-sm ${pathname === "/contact" ? "bg-slate-100 text-slate-900 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-100 hover:text-sky-700"}`}
                onClick={close}
              >
                Contact
              </a>
              <div className="border-t border-slate-200" />
              {isLoggedIn ? (
                <>
                  <a
                    href="/dashboard"
                    className={`block px-4 py-3 text-sm ${pathname === "/dashboard" ? "bg-slate-100 text-slate-900 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-100 hover:text-sky-700"}`}
                    onClick={close}
                  >
                    Dashboard
                  </a>
                  <a
                    href="/profile"
                    className={`block px-4 py-3 text-sm ${pathname === "/profile" ? "bg-slate-100 text-slate-900 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-100 hover:text-sky-700"}`}
                    onClick={close}
                  >
                    Profile
                  </a>
                  {isAdmin && (
                    <a
                      href="/admin"
                      className={`block px-4 py-3 text-sm ${pathname === "/admin" ? "bg-slate-100 text-slate-900 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-100 hover:text-sky-700"}`}
                      onClick={close}
                    >
                      Admin
                    </a>
                  )}
                  <LogoutButton />
                </>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    className="block px-4 py-3 text-sm text-slate-600 hover:bg-slate-100 hover:text-sky-700"
                    onClick={close}
                  >
                    Login
                  </Link>
                  <Link
                    href="/auth/register"
                    className="block px-4 py-3 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
                    onClick={close}
                  >
                    Sign up
                  </Link>
                </>
              )}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                onClick={close}
                className="w-full px-4 py-2 text-sm font-medium text-slate-500 hover:text-stone-900 hover:bg-slate-50 rounded-md"
              >
                Close
              </button>
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
}