import { ROLES, type RoleType } from "./CONSTANTS";

export type TabItem = {
  name: string;
  title: string;
  icon: string;
  roles: readonly string[];
};

const ALL_ROLES: readonly RoleType[] = Object.values(ROLES);

/**
 * Keep the persistent mobile navigation intentionally compact.
 * All remaining modules stay available from the three-level drawer.
 */
export const TAB_ITEMS = [
  { name: "/dashboard", title: "Dashboard", icon: "layout-dashboard", roles: ALL_ROLES },
  { name: "/academics", title: "Academics", icon: "book-open", roles: ALL_ROLES },
  { name: "/notifications", title: "Alerts", icon: "bell", roles: ALL_ROLES },
  { name: "/profile", title: "Profile", icon: "user-round", roles: ALL_ROLES },
] as const satisfies readonly TabItem[];
