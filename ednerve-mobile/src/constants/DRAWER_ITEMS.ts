
/* src/constants/DRAWER_ITEMS.ts */

import { ROLES, type RoleType } from "./CONSTANTS";

export type DrawerItem = {
  name: string;
  title: string;
  icon: string;
  roles: readonly string[];
  roleTitles?: Partial<Record<RoleType, string>>;
  badgeCount?: number;
  type?: "menu";
};

const ALL_ROLES: readonly RoleType[] = Object.values(ROLES);

export const DRAWER_ITEMS = [
  {
    name: "/dashboard",
    title: "Home",
    icon: "house.fill",
    roles: ALL_ROLES,
  },
  {
    name: "/profile",
    title: "Profile",
    icon: "person.crop.circle.fill",
    roles: ALL_ROLES,
  },
  {
    name: "/settings",
    title: "Settings",
    icon: "settings",
    roles: ALL_ROLES,
  },
  {
    name: "menu",
    title: "Menu",
    icon: "line.3.horizontal",
    roles: ALL_ROLES,
    type: "menu",
  },
] as const satisfies readonly DrawerItem[];
