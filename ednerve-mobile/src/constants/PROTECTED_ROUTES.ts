
/* Routes that require an authenticated session. */

export const PROTECTED_ROUTES = [
  "/dashboard",
  "/academics",
  "/attendance",
  "/examinations",
  "/finance",
  "/documents",
  "/profile",
  "/settings",
] as const;

export type ProtectedRoute = (typeof PROTECTED_ROUTES)[number];

export const isProtectedRoute = (pathname: string): boolean =>
  (PROTECTED_ROUTES as readonly string[]).includes(pathname);
