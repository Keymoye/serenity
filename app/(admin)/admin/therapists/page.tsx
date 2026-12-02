"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { logger } from "@/lib/utils/logger";
import { apiFetch } from "@/lib/utils/api";
import TherapistForm from "@/components/admin/TherapistForm";
import Image from "next/image";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";

type TherapistRow = {
  id: string;
  name: string;
  title: string | null;
  photo_url: string | null;
  bio_short: string | null;
  is_active: boolean | null;
  created_at: string | null;
};

export default function AdminTherapistsPage() {
  const pushToast = useToast();
  const [therapists, setTherapists] = useState<TherapistRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingTherapist, setEditingTherapist] = useState<TherapistRow | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useFocusTrap({ active: showForm, containerRef: modalRef, onEscape: () => setShowForm(false) });

  const loadTherapists = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<TherapistRow[]>("/api/admin/therapists");
      setTherapists(data);
    } catch (err) {
      logger.error("Unexpected error loading therapists", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTherapists();
  }, [loadTherapists]);

  const handleToggleActive = async (t: TherapistRow) => {
    setTogglingId(t.id);
    try {
      await apiFetch("/api/admin/therapists", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: t.id, is_active: !t.is_active }),
      });
      setTherapists((prev) => prev.map((p) => (p.id === t.id ? { ...p, is_active: !p.is_active } : p)));
      pushToast("success", t.is_active ? "Therapist hidden" : "Therapist activated");
    } catch (err) {
      logger.error("Failed to toggle therapist active", err, { therapistId: t.id });
      pushToast("error", "Failed to update therapist");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">Therapists</h1>
        <p className="text-sm text-slate-700">Manage therapist profiles and availability.</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Existing therapists</h2>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left">Photo</th>
                <th className="px-3 py-2 text-left">Name</th>
                <th className="px-3 py-2 text-left">Title</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-sm text-slate-600">Loading therapists...</td>
                </tr>
              ) : therapists.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8">
                    <div className="text-center space-y-2">
                      <p className="text-sm text-slate-600">
                        No therapists yet.
                      </p>
                      <p className="text-xs text-slate-500">
                        Add your first therapist to start
                        accepting bookings.
                      </p>
                      <button
                        onClick={() => setShowForm(true)}
                        className="mt-2 rounded-full bg-slate-900
                                   px-4 py-1.5 text-xs font-medium
                                   text-white hover:bg-slate-700"
                      >
                        Add therapist
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                therapists.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3">
                      {t.photo_url ? (
                        <div className="relative h-10 w-10">
                          <Image
                            src={t.photo_url}
                            alt={t.name}
                            fill
                            className="object-cover rounded-full"
                            style={{ objectFit: 'cover' }}
                          />
                        </div>
                      ) : (
                        <div className="h-10 w-10 rounded-full 
                                        bg-stone-100 flex items-center 
                                        justify-center text-xs 
                                        font-medium text-stone-600">
                          {t.name
                            .split(" ")
                            .map((n: string) => n[0])
                            .join("")
                            .slice(0, 2)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-900">{t.name}</td>
                    <td className="px-3 py-2 text-slate-700">{t.title ?? "—"}</td>
                    <td className="px-3 py-2">
                      <Badge status={t.is_active ? 'available' : 'no_show'} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() => {
                          setEditingTherapist(t)
                          setShowForm(true)
                        }}
                        className="text-sm text-sky-600 
                                   hover:text-sky-800 
                                   transition-colors mr-2"
                      >
                        Edit
                      </button>
                      <button type="button" onClick={() => handleToggleActive(t)} disabled={togglingId === t.id} className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed">{t.is_active ? "Deactivate" : "Activate"}</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 md:hidden">
          {loading ? (
            <p className="px-4 py-4 text-sm text-slate-600">Loading therapists...</p>
          ) : therapists.length === 0 ? (
            <div className="text-center space-y-2 px-4 py-8">
              <p className="text-sm text-slate-600">No therapists yet.</p>
              <p className="text-xs text-slate-500">Add your first therapist to start accepting bookings.</p>
              <Button size="sm" onClick={() => setShowForm(true)}>Add therapist</Button>
            </div>
          ) : (
            therapists.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                <div className="flex items-center gap-3">
                  {t.photo_url ? (
                    <div className="relative h-10 w-10">
                      <Image src={t.photo_url} alt={t.name} fill className="object-cover rounded-full" style={{ objectFit: 'cover' }} />
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-stone-100 flex items-center justify-center text-xs font-medium text-stone-600">
                      {t.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 truncate">{t.name}</p>
                    <p className="text-xs text-slate-700">{t.title ?? "—"}</p>
                  </div>
                  <Badge status={t.is_active ? 'available' : 'no_show'} />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button size="sm" variant="ghost" onClick={() => { setEditingTherapist(t); setShowForm(true); }}>Edit</Button>
                  <Button size="sm" variant="secondary" onClick={() => handleToggleActive(t)} disabled={togglingId === t.id}>{t.is_active ? "Deactivate" : "Activate"}</Button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Create new therapist</h2>
        <button
          onClick={() => {
            setEditingTherapist(null)
            setShowForm(true)
          }}
          className="rounded-full bg-sky-600 px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-sky-700"
        >
          Add therapist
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
            aria-labelledby="therapist-modal-title"
            className="bg-white rounded-2xl shadow-xl 
                       w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center 
                            justify-between mb-4">
              <h2 id="therapist-modal-title" className="text-lg font-semibold 
                             text-stone-800">
                {editingTherapist 
                  ? "Edit therapist" 
                  : "Add therapist"}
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
            <TherapistForm
              initial={editingTherapist ? {
                id: editingTherapist.id,
                name: editingTherapist.name,
                title: editingTherapist.title ?? "",
                photo_url: editingTherapist.photo_url ?? "",
                bio_short: editingTherapist.bio_short ?? "",
                is_active: editingTherapist.is_active ?? true
              } : undefined}
              onSaved={() => {
                setShowForm(false)
                setEditingTherapist(null)
                loadTherapists()
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
