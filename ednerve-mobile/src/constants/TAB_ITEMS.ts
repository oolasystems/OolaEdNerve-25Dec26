
import { ROLES, type RoleType } from "./CONSTANTS";

export type TabItem = {
  name: string;
  title: string;
  icon: string;
  roles: readonly string[];
  roleTitles?: Partial<Record<RoleType, string>>;
  badgeCount?: number;
  type?: "menu";
};

const ALL_ROLES: readonly RoleType[] = Object.values(ROLES);

export const TAB_ITEMS = [
  {
    name: "/dashboard",
    title: "Home",
    icon: "house.fill",
    roles: ALL_ROLES,
  },
  {
    name: "/academics",
    title: "Academics",
    icon: "book.fill",
    roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.FACULTY],
  },
  {
    name: "/attendance",
    title: "Attendance",
    icon: "calendar.fill",
    roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.FACULTY],
  },
  {
    name: "/examinations",
    title: "Examinations",
    icon: "document.fill",
    roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.FACULTY],
  },
  {
    name: "/finance",
    title: "Fees",
    icon: "creditcard.fill",
    roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.ACCOUNTANT],
  },
  {
    name: "/documents",
    title: "Documents",
    icon: "folder.fill",
    roles: [ROLES.STUDENT, ROLES.PARENT, ROLES.FACULTY],
  },
  {
    name: "/profile",
    title: "Profile",
    icon: "person.crop.circle.fill",
    roles: ALL_ROLES,
  },
  {
    name: "menu",
    title: "Menu",
    icon: "line.3.horizontal",
    roles: ALL_ROLES,
    type: "menu",
  },
] as const satisfies readonly TabItem[];
