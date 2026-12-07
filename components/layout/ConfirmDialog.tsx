"use client";

import React, { useRef } from 'react';
import { useFocusTrap } from "@/components/ui/useFocusTrap";

interface ConfirmDialogProps {
  open: boolean;
  title?: string;
  description?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title = 'Confirm', description, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap({ active: open, containerRef: dialogRef, onEscape: onCancel });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onCancel}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="mx-4 max-w-lg rounded-xl bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="confirm-dialog-title" className="text-sm font-semibold text-slate-900">
          {title}
        </h3>
        {description && <p id="confirm-dialog-description" className="mt-2 text-xs text-slate-600">{description}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded border border-slate-200 px-3 py-1 text-sm text-slate-900 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
