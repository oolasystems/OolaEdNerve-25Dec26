
/* Public routes available without an authenticated session. */

export const PUBLIC_ROUTES = [
  "/",
  "/splash",
  "/login",
  "/logout",
] as const;

export type PublicRoute = (typeof PUBLIC_ROUTES)[number];

export const isPublicRoute = (pathname: string): boolean =>
  (PUBLIC_ROUTES as readonly string[]).includes(pathname);
