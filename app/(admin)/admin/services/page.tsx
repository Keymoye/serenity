"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { logger } from "@/lib/utils/logger";
import { apiFetch } from "@/lib/utils/api";
import ServiceForm from "@/components/admin/ServiceForm";
import Image from "next/image";
import { formatPrice } from "@/lib/utils/format";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

type ServiceRow = {
  id: string;
  name: string;
  category: string | null;
  duration_minutes: number | null;
  price: number | null;
  is_active: boolean | null;
  first_image_url: string | null;
  updated_at: string | null;
};



export default function AdminServicesPage() {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRow | null>(null);
  const [showForm, setShowForm] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useFocusTrap({ active: showForm, containerRef: modalRef, onEscape: () => setShowForm(false) });

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<ServiceRow[]>("/api/admin/services");
      setServices(data);
    } catch (error) {
      logger.error("Unexpected error while loading admin services", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const handleToggleActive = async (service: ServiceRow) => {
    try {
        try {
        await apiFetch("/api/admin/services", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: service.id, is_active: !service.is_active, name: service.name, category: service.category, duration_minutes: service.duration_minutes, price: service.price }),
        });
        await loadServices();
      } catch (err) {
        logger.error("Failed to toggle service active", err, { serviceId: service.id });
      }
    } catch (error) {
      logger.error("Unexpected error toggling service active", error, {
        serviceId: service.id,
      });
    }
  };



  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">
          Services
        </h1>
        <p className="text-sm text-slate-700">
          Manage your catalog of treatments, pricing, and availability.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Existing services
        </h2>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left">Image</th>
                <th className="px-3 py-2 text-left">Name</th>
                <th className="px-3 py-2 text-left">Category</th>
                <th className="px-3 py-2 text-left">Duration</th>
                <th className="px-3 py-2 text-left">Price</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-4 text-sm text-slate-600"
                  >
                    Loading services...
                  </td>
                </tr>
              ) : services.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-8"
                  >
                    <div className="text-center space-y-2">
                      <p className="text-sm text-slate-600">
                        No services yet.
                      </p>
                      <p className="text-xs text-slate-500">
                        Add your first service to start
                        accepting bookings.
                      </p>
                      <button
                        onClick={() => {
                          setEditingService(null)
                          setShowForm(true)
                        }}
                        className="mt-2 rounded-full bg-slate-900
                                   px-4 py-1.5 text-xs font-medium
                                   text-white hover:bg-slate-700"
                      >
                        Add service
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                services.map((service) => (
                  <tr key={service.id}>
                    <td className="px-4 py-3">
                      {service.first_image_url ? (
                        <div className="relative h-10 w-10">
                          <Image
                            src={service.first_image_url}
                            alt={service.name}
                            fill
                            className="object-cover rounded-lg"
                            style={{ objectFit: 'cover' }}
                          />
                        </div>
                      ) : (
                        <div className="h-10 w-10 rounded-lg 
                                        bg-stone-100 flex items-center 
                                        justify-center text-slate-500 
                                        text-xs">
                          No img
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium text-slate-900">
                        {service.name}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {service.category || "—"}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {service.duration_minutes
                        ? `${service.duration_minutes} min`
                        : "—"}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {service.price != null
                        ? formatPrice(service.price)
                        : "—"}
                    </td>
                    <td className="px-3 py-2">
                      <Badge status={service.is_active ? 'available' : 'no_show'} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() => {
                          setEditingService(service)
                          setShowForm(true)
                        }}
                        className="text-sm text-sky-600 
                                   hover:text-sky-800 
                                   transition-colors mr-2"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(service)}
                        className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {service.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 md:hidden">
          {loading ? (
            <p className="px-4 py-4 text-sm text-slate-600">Loading services...</p>
          ) : services.length === 0 ? (
            <div className="text-center space-y-2 px-4 py-8">
              <p className="text-sm text-slate-600">No services yet.</p>
              <p className="text-xs text-slate-500">Add your first service to start accepting bookings.</p>
              <Button size="sm" onClick={() => { setEditingService(null); setShowForm(true); }}>Add service</Button>
            </div>
          ) : (
            services.map((service) => (
              <div key={service.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                <div className="flex items-center gap-3">
                  {service.first_image_url ? (
                    <div className="relative h-10 w-10">
                      <Image src={service.first_image_url} alt={service.name} fill className="object-cover rounded-lg" style={{ objectFit: 'cover' }} />
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-lg bg-stone-100 flex items-center justify-center text-slate-500 text-xs">No img</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 truncate">{service.name}</p>
                    <p className="text-xs text-slate-700">{service.category || "—"} · {service.duration_minutes ? `${service.duration_minutes} min` : "—"} · {service.price != null ? formatPrice(service.price) : "—"}</p>
                  </div>
                  <Badge status={service.is_active ? 'available' : 'no_show'} />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button size="sm" variant="ghost" onClick={() => { setEditingService(service); setShowForm(true); }}>Edit</Button>
                  <Button size="sm" variant="secondary" onClick={() => handleToggleActive(service)}>{service.is_active ? "Deactivate" : "Activate"}</Button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">
          Create new service
        </h2>
        <button
          onClick={() => {
            setEditingService(null)
            setShowForm(true)
          }}
          className="rounded-full bg-sky-600 px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-sky-700"
        >
          Add service
        </button>
      </section>

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-start
                     justify-center bg-black/40 
                     overflow-y-auto p-4 pt-16"
          onClick={() => setShowForm(false)}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-modal-title"
            className="bg-white rounded-2xl shadow-xl 
                       w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center 
                            justify-between mb-4">
              <h2 id="service-modal-title" className="text-lg font-semibold 
                             text-stone-800">
                {editingService 
                  ? "Edit service" 
                  : "Add service"}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="text-slate-500 
                           hover:text-stone-600 
                           text-xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <ServiceForm
              initial={editingService ? {
                ...editingService,
                duration_minutes: editingService.duration_minutes ?? 0,
                price: editingService.price ?? 0,
                category: editingService.category ?? undefined,
                is_active: editingService.is_active ?? true
              } : undefined}
              onSaved={() => {
                setShowForm(false)
                setEditingService(null)
                loadServices()
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

