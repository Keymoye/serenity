"use client";
import React, { useState, useEffect } from "react";
import { postJson, apiFetch } from "@/lib/utils/api";
import { Spinner } from "@/components/ui/Spinner";
import { ImageUpload } from "@/components/ui/ImageUpload";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";
import { logger } from "@/lib/utils/logger";
import type { AdminTherapistInput } from "@/lib/utils/validation";
import { adminTherapistSchema } from "@/lib/utils/validation";

type TherapistFormInput = AdminTherapistInput & { id?: string };

type Props = {
  initial?: TherapistFormInput | null;
  onSaved?: () => void;
};

export default function TherapistForm({ initial, onSaved }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [photoUrl, setPhotoUrl] = useState(initial?.photo_url ?? "");
  const entityId = initial?.id ?? "new";
  const [bio, setBio] = useState(initial?.bio_short ?? "");
  const [isActive, setIsActive] = useState<boolean>(initial?.is_active ?? true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [allServices, setAllServices] = useState<
    Array<{ id: string; name: string; category: string | null }>
  >([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);

  useEffect(() => {
    async function load() {
      setLoadingServices(true);
      try {
        const data = await apiFetch<{ services: Array<{ id: string; name: string; category: string | null }> }>('/api/admin/therapists?forAssignment=true');
        setAllServices(data.services ?? []);

        if (initial?.id) {
          const assignData = await apiFetch<{ services: Array<{ id: string }> }>(`/api/therapists/${initial.id}`);
          const currentIds = (assignData.services ?? [])
            .map((s: { id: string }) => s.id);
          setSelectedServiceIds(currentIds);
        }
      } catch (err) {
        logger.error("Failed to load services for therapist form", err);
      } finally {
        setLoadingServices(false);
      }
    }
    load();
  }, [initial?.id]);

  function toggleService(serviceId: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    const payload = { name, title, photo_url: photoUrl, bio_short: bio, is_active: Boolean(isActive), serviceIds: selectedServiceIds };
    
    const parsed = adminTherapistSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {}
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string
        if (field) errs[field] = issue.message
      })
      setFieldErrors(errs)
      setLoading(false)
      return
    }
    setFieldErrors({})
    
    try {
      if (initial?.id) {
        await apiFetch(`/api/admin/therapists`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: initial.id, ...payload }),
        });
      } else {
        await postJson(`/api/admin/therapists`, payload);
      }
      onSaved?.();
    } catch (err: unknown) {
      logger.error('Failed to save therapist', err);
      setError(err instanceof Error ? err.message : "Failed to save therapist");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <div className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</div>}
      <Input
        id="name"
        label="Name"
        value={name}
        onChange={(e) => {
          setName(e.target.value)
          if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: '' }))
        }}
        error={fieldErrors.name || undefined}
        required
      />
      <Input
        id="title"
        label="Title"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value)
          if (fieldErrors.title) setFieldErrors(prev => ({ ...prev, title: '' }))
        }}
        error={fieldErrors.title || undefined}
      />
      <div>
        <ImageUpload
          currentUrl={photoUrl}
          bucket="therapist-photos"
          entityId={entityId}
          onUpload={(url) => setPhotoUrl(url)}
          label="Profile photo"
          aspectRatio="square"
        />
      </div>
      <TextArea
        id="bio"
        label="Bio"
        value={bio ?? ""}
        onChange={(e) => {
          setBio(e.target.value)
          if (fieldErrors.bio_short) setFieldErrors(prev => ({ ...prev, bio_short: '' }))
        }}
        error={fieldErrors.bio_short || undefined}
        rows={3}
      />
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-700">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span className="text-sm text-slate-700">Active</span>
        </label>
      </div>
      <div>
        <label className="block text-xs font-medium uppercase tracking-wide text-slate-700 mb-1">
          Services offered
        </label>
        {loadingServices ? (
          <p className="text-sm text-slate-500">
            Loading services...
          </p>
        ) : allServices.length === 0 ? (
          <p className="text-sm text-slate-500">
            No services available
          </p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto border border-slate-200 rounded-xl p-3">
            {allServices.map((service) => (
              <label
                key={service.id}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={selectedServiceIds.includes(service.id)}
                  onChange={() => toggleService(service.id)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-800 focus:ring-brand-500"
                />
                <span className="text-sm text-stone-700 group-hover:text-stone-900">
                  {service.name}
                  {service.category && (
                    <span className="text-slate-500 ml-1">
                      · {service.category}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
      <div>
        <Button
          type="submit"
          disabled={loading}
          variant="primary"
          size="sm"
        >
          {loading ? (
            <>
              <Spinner size={4} /> Saving...
            </>
          ) : initial ? (
            "Update"
          ) : (
            "Create"
          )}
        </Button>
      </div>
    </form>
  );
}
