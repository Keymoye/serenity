/**
 * Cross-tab authentication session synchronization.
 *
 * When a user signs out in one tab, other open tabs must not continue to
 * display authenticated UI or allow access to protected pages. This module
 * broadcasts a `storage` event on sign-out/sign-in so every tab can react.
 *
 * Usage:
 *   - Call `broadcastSignOut()` after a successful logout (any tab).
 *   - Call `broadcastSignIn()` after a successful login (any tab).
 *   - Use `useAuthSync()` in a client component mounted on every page
 *     (e.g. the root layout) to listen and react (redirect / refresh).
 */

const STORAGE_KEY = "serenity:auth:event";
const EVENT_SIGN_OUT = "sign-out";
const EVENT_SIGN_IN = "sign-in";

// Local listeners for the originating tab. The `storage` event does not fire
// in the tab that wrote to sessionStorage, so we maintain a local registry
// and invoke handlers directly after broadcasting.
const localListeners = new Set<AuthSyncHandler>();

function notifyLocalListeners(event: {
  type: "sign-out" | "sign-in";
  timestamp: number;
}) {
  for (const handler of localListeners) {
    try {
      handler(event);
    } catch {
      // ignore handler errors
    }
  }
}

/** Broadcast a sign-out event to all other tabs (and to this tab's listeners). */
export function broadcastSignOut() {
  if (typeof sessionStorage === "undefined") return;
  try {
    const payload = JSON.stringify({
      type: EVENT_SIGN_OUT,
      ts: Date.now(),
    });
    // Writing to sessionStorage triggers a `storage` event in other tabs
    // (same origin). We write a dummy key so the event carries our payload.
    sessionStorage.setItem(STORAGE_KEY, payload);
    // Immediately remove so the next sign-out can fire another event.
    sessionStorage.removeItem(STORAGE_KEY);
    // Notify listeners in this tab as well (storage event doesn't fire locally).
    notifyLocalListeners({ type: EVENT_SIGN_OUT, timestamp: Date.now() });
  } catch {
    // sessionStorage unavailable — cross-tab sync not possible in this tab.
  }
}

/** Broadcast a sign-in event to all other tabs (and to this tab's listeners). */
export function broadcastSignIn() {
  if (typeof sessionStorage === "undefined") return;
  try {
    const payload = JSON.stringify({
      type: EVENT_SIGN_IN,
      ts: Date.now(),
    });
    sessionStorage.setItem(STORAGE_KEY, payload);
    sessionStorage.removeItem(STORAGE_KEY);
    // Notify listeners in this tab as well.
    notifyLocalListeners({ type: EVENT_SIGN_IN, timestamp: Date.now() });
  } catch {
    // ignore
  }
}

/**
 * Callback shape for consumers of cross-tab auth events.
 */
export type AuthSyncHandler = (event: {
  type: "sign-out" | "sign-in";
  timestamp: number;
}) => void;

/**
 * Subscribe to cross-tab auth events. Returns an unsubscribe function.
 *
 * Note: the `storage` event only fires in *other* tabs, not the tab that
 * originated the write. The originating tab is responsible for its own
 * navigation (e.g. the logout button redirects itself).
 */
export function subscribeToAuthSync(handler: AuthSyncHandler): () => void {
  // Register for same-tab notifications (broadcastSignOut/broadcastSignIn
  // invoke local listeners directly since storage events don't fire locally).
  localListeners.add(handler);

  if (typeof window === "undefined" || !window.addEventListener) {
    return () => {
      localListeners.delete(handler);
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (event.storageArea !== sessionStorage) return;
    if (event.key !== STORAGE_KEY) return;
    if (!event.newValue) return;

    try {
      const payload = JSON.parse(event.newValue);
      if (payload.type === EVENT_SIGN_OUT || payload.type === EVENT_SIGN_IN) {
        handler({
          type: payload.type,
          timestamp: payload.ts ?? Date.now(),
        });
      }
    } catch {
      // malformed payload — ignore
    }
  };

  window.addEventListener("storage", onStorage);
  return () => {
    localListeners.delete(handler);
    window.removeEventListener("storage", onStorage);
  };
}
