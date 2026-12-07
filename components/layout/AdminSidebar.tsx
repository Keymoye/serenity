"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export const NAV_ITEMS = [
  {
    href: "/admin",
    label: "Dashboard",
  },
  {
    href: "/admin/bookings",
    label: "Bookings",
  },
  {
    href: "/admin/therapists",
    label: "Therapists",
  },
  {
    href: "/admin/services",
    label: "Services",
  },
  {
    href: "/admin/schedule",
    label: "Schedule",
  },
  {
    href: "/admin/messages",
    label: "Messages",
  },
  {
    href: "/admin/settings",
    label: "Settings",
  },
]

export function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <nav className="flex-1 space-y-1">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${isActive ? "bg-slate-100 text-sky-700 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-50"}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 flex-col gap-1 border-r border-slate-200 bg-white p-4 md:block">
      <nav>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${isActive ? "bg-slate-100 text-sky-700 border-l-4 border-sky-700" : "text-slate-600 hover:bg-slate-50"}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}