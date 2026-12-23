
/* Public routes available without an authenticated session. */

export const PUBLIC_ROUTES = [
  "/",
  "/splash",
  "/login",
  "/logout",
  "/apply",
] as const;

export type PublicRoute = (typeof PUBLIC_ROUTES)[number];

export const isPublicRoute = (pathname: string): boolean =>
  (PUBLIC_ROUTES as readonly string[]).some(
    (path) =>
      pathname === path ||
      (path !== "/" && pathname.startsWith(`${path}/`)),
  );
