import { SpaNavbar } from "./SpaNavbar";
import { requireCurrentUser } from "@/lib/services/authService";

/**
 * Resolves the current user for the navbar (F-008).
 *
 * Kept out of the root layout so the layout itself stays static and only this
 * subtree suspends. `requireCurrentUser` runs in "null" mode: it never throws
 * and never redirects, returning null for anonymous visitors.
 */
export async function CurrentUserNav() {
  const current = await requireCurrentUser({ route: "layout" });
  return <SpaNavbar current={current} />;
}
