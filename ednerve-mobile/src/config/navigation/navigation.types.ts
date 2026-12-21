
/**
 * Mobile navigation types.
 *
 * Modeled after ednerve-web's navigation config but simplified for mobile:
 * - Icon names are strings (resolved via IconSymbol), not LucideIcon components.
 * - Visibility is driven by account type and permission codes from the API.
 * - Backend authorization remains authoritative for every protected endpoint.
 */

export type AccountType = "institution" | "student" | "platform";

export interface NavigationAction {
  label: string;
  targetItemId: string;
  icon?: string;
}

export interface NavigationItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  description?: string;
  accountTypes: AccountType[];
  permissions?: string[];
  action?: NavigationAction;
}

export interface NavigationSection {
  id: string;
  title: string;
  collapsible?: boolean;
  items: NavigationItem[];
}

export interface NavigationAreaConfig {
  id: string;
  label: string;
  icon: string;
  route: string;
  accountTypes: AccountType[];
  permissions?: string[];
  defaultItemId: string;
  sections: NavigationSection[];
}
