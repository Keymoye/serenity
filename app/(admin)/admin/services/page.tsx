"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api";
import { formatPrice } from "@/lib/utils/format";
import { Button } from "@/components/ui/Button";

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiFetch("/api/admin/services").then((data: any) => {
      setServices(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="p-4 animate-pulse rounded-xl bg-slate-100 h-32" />;
  if (services.length === 0) return <div className="p-4 text-sm text-slate-600">No services.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Services</h2>
        <Button variant="primary" onClick={() => { setEditing(null); setOpen(true); }}>
          Add service
        </Button>
      </div>

      {/* Table view: md+ */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
        <table className="w-full text-left border-collapse border border-slate-200">
          <thead>
            <tr className="bg-slate-50 text-xs text-slate-600">
              <th className="p-3 border-b border-slate-200">Name</th>
              <th className="p-3 border-b border-slate-200">Price</th>
              <th className="p-3 border-b border-slate-200">Duration</th>
              <th className="p-3 border-b border-slate-200">Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s: any) => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="p-3 text-sm text-slate-900">{s.name}</td>
                <td className="p-3 text-sm text-slate-600">{formatPrice(s.price)}</td>
                <td className="p-3 text-sm text-slate-600">{s.duration_minutes} min</td>
                <td className="p-3">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setOpen(true); }}>
                    Edit
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Card view: below md */}
      <div className="md:hidden space-y-3">
        {services.map((s: any) => (
          <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 truncate">{s.name}</p>
                <p className="text-xs text-slate-700">{formatPrice(s.price)} · {s.duration_minutes} min</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setOpen(true); }}>
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
