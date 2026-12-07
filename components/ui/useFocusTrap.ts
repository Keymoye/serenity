"use client";

import { useCallback, useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

interface UseFocusTrapOptions {
  active: boolean;
  containerRef: React.RefObject<HTMLElement | null>;
  onEscape?: () => void;
}

/**
 * Traps Tab focus inside `containerRef.current` while `active` is true,
 * handles Escape via `onEscape`, and restores focus to the previously
 * focused element when the trap deactivates.
 */
export function useFocusTrap({ active, containerRef, onEscape }: UseFocusTrapOptions) {
  const previousFocus = useRef<HTMLElement | null>(null);
  // Keep the latest callback in a ref so the keydown listener identity stays
  // stable across renders without re-subscribing or re-initializing the trap.
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  const activate = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const first = container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    if (first) {
      first.focus({ preventScroll: true });
    }
  }, [containerRef]);

  const handleKeydown = useCallback((e: KeyboardEvent) => {
    if (!active) return;
    const container = containerRef.current;
    if (!container || !container.contains(e.target as Node)) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      onEscapeRef.current?.();
      return;
    }

    if (e.key !== 'Tab') return;
    const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusables.length === 0) return;

    e.preventDefault();
    const index = focusables.indexOf(e.target as HTMLElement);
    if (e.shiftKey) {
      focusables[index <= 0 ? focusables.length - 1 : index - 1]?.focus({ preventScroll: true });
    } else {
      focusables[index >= focusables.length - 1 ? 0 : index + 1]?.focus({ preventScroll: true });
    }
  }, [active, containerRef]);

  useEffect(() => {
    if (!active) return;

    document.addEventListener('keydown', handleKeydown);
    previousFocus.current = document.activeElement as HTMLElement | null;
    requestAnimationFrame(activate);

    return () => {
      document.removeEventListener('keydown', handleKeydown);
      previousFocus.current?.focus?.({ preventScroll: true });
      previousFocus.current = null;
    };
  }, [active, handleKeydown, activate]);
}
