
/**
 * Platform Administrator navigation for mobile.
 *
 * Superadmin screens for platform-level institution and user management.
 * Visibility is driven by effective permission codes returned by the API;
 * backend authorization remains authoritative for every protected endpoint.
 */

import type { NavigationAreaConfig } from "./navigation.types";

export const platformNavigation: NavigationAreaConfig[] = [
  // 1. PLATFORM DASHBOARD
  {
    id: "platform-dashboard",
    label: "Overview",
    icon: "layout-dashboard",
    route: "/platform/dashboard",
    accountTypes: ["platform"],
    permissions: ["platform.institutions.view"],
    defaultItemId: "platform-overview",

    sections: [
      {
        id: "platform",
        title: "PLATFORM",

        items: [
          {
            id: "platform-overview",
            label: "Platform Dashboard",
            icon: "layout-dashboard",
            route: "/platform/dashboard",
            description: "Consolidated snapshot of all registered institutions.",
            accountTypes: ["platform"],
            permissions: ["platform.institutions.view"],
          },
        ],
      },
    ],
  },

  // 2. INSTITUTIONS
  {
    id: "platform-institutions",
    label: "Institutions",
    icon: "building-2",
    route: "/platform/institutions",
    accountTypes: ["platform"],
    permissions: ["platform.institutions.view"],
    defaultItemId: "platform-institutions-list",

    sections: [
      {
        id: "platform-institutions-list",
        title: "INSTITUTIONS",

        items: [
          {
            id: "platform-institutions-list",
            label: "Institution Directory",
            icon: "building-2",
            route: "/platform/institutions",
            description: "Registered institutions, status, and subscription details.",
            accountTypes: ["platform"],
            permissions: ["platform.institutions.view"],
          },
          {
            id: "platform-institution-settings",
            label: "Institution Settings",
            icon: "settings",
            route: "/platform/institutions/settings",
            description: "Manage institution-level configuration and limits.",
            accountTypes: ["platform"],
            permissions: ["platform.institutions.manage"],
          },
        ],
      },
    ],
  },

  // 3. USERS
  {
    id: "platform-users",
    label: "Users",
    icon: "users",
    route: "/platform/users",
    accountTypes: ["platform"],
    permissions: ["platform.users.view"],
    defaultItemId: "platform-users-list",

    sections: [
      {
        id: "platform-users-list",
        title: "USERS",

        items: [
          {
            id: "platform-users-list",
            label: "Platform Users",
            icon: "users",
            route: "/platform/users",
            description: "Platform-level user accounts and access coverage.",
            accountTypes: ["platform"],
            permissions: ["platform.users.view"],
          },
          {
            id: "platform-users-roles",
            label: "Role Assignments",
            icon: "key-round",
            route: "/platform/users/roles",
            description: "Assign and revoke platform-level roles.",
            accountTypes: ["platform"],
            permissions: ["platform.users.manage"],
          },
        ],
      },
    ],
  },

  // 4. SECURITY
  {
    id: "platform-security",
    label: "Security",
    icon: "shield-check",
    route: "/platform/security",
    accountTypes: ["platform"],
    permissions: ["platform.security.view"],
    defaultItemId: "platform-security-sessions",

    sections: [
      {
        id: "platform-security",
        title: "SECURITY",

        items: [
          {
            id: "platform-security-sessions",
            label: "Active Sessions",
            icon: "monitor",
            route: "/platform/security/sessions",
            description: "Review active platform sessions and MFA status.",
            accountTypes: ["platform"],
            permissions: ["platform.security.view"],
          },
          {
            id: "platform-security-audit",
            label: "Audit Logs",
            icon: "file-text",
            route: "/platform/security/audit",
            description: "Platform-wide security and audit trail.",
            accountTypes: ["platform"],
            permissions: ["platform.security.audit"],
          },
        ],
      },
    ],
  },

  // 5. NOTIFICATIONS
  {
    id: "platform-notifications",
    label: "Notifications",
    icon: "bell",
    route: "/platform/notifications",
    accountTypes: ["platform"],
    defaultItemId: "platform-notifications-centre",

    sections: [
      {
        id: "platform-notifications-main",
        title: "NOTIFICATIONS",

        items: [
          {
            id: "platform-notifications-centre",
            label: "Notification Centre",
            icon: "bell",
            route: "/platform/notifications",
            description: "Review all platform notifications.",
            accountTypes: ["platform"],
          },
          {
            id: "platform-notifications-preferences",
            label: "Preferences",
            icon: "settings",
            route: "/platform/notifications/preferences",
            description: "Personal notification channel preferences.",
            accountTypes: ["platform"],
          },
        ],
      },
    ],
  },

  // 6. ACCESS / PERMISSIONS
  {
    id: "platform-access",
    label: "Access",
    icon: "key-round",
    route: "/platform/access/permissions",
    accountTypes: ["platform"],
    permissions: ["platform.permissions.view"],
    defaultItemId: "platform-access-permissions",

    sections: [
      {
        id: "platform-access-permissions",
        title: "ACCESS",

        items: [
          {
            id: "platform-access-permissions",
            label: "Permission Catalogue",
            icon: "key-round",
            route: "/platform/access/permissions",
            description: "Platform-level permissions available for assignment.",
            accountTypes: ["platform"],
            permissions: ["platform.permissions.view"],
          },
          {
            id: "platform-access-roles",
            label: "Role Catalogue",
            icon: "users",
            route: "/platform/access/roles",
            description: "Platform roles available for assignment.",
            accountTypes: ["platform"],
            permissions: ["platform.roles.view"],
          },
          {
            id: "platform-access-assignments",
            label: "Role Assignments",
            icon: "clipboard-list",
            route: "/platform/access/assignments",
            description: "Assign and revoke platform-level roles.",
            accountTypes: ["platform"],
            permissions: ["platform.role_assignments.view"],
          },
        ],
      },
    ],
  },

  // 7. CONFIGURATION
  {
    id: "platform-configuration",
    label: "Configuration",
    icon: "settings",
    route: "/platform/configuration/academic",
    accountTypes: ["platform"],
    permissions: ["platform.configuration.view"],
    defaultItemId: "platform-config-academic",

    sections: [
      {
        id: "platform-configuration-main",
        title: "CONFIGURATION",

        items: [
          {
            id: "platform-config-academic",
            label: "Academic Configuration",
            icon: "book-open",
            route: "/platform/configuration/academic",
            description: "Platform-wide academic settings and defaults.",
            accountTypes: ["platform"],
            permissions: ["platform.configuration.view"],
          },
          {
            id: "platform-config-system",
            label: "System Configuration",
            icon: "settings",
            route: "/platform/configuration/system",
            description: "Platform system settings and feature flags.",
            accountTypes: ["platform"],
            permissions: ["platform.configuration.manage"],
          },
        ],
      },
    ],
  },

  // 8. ADMINISTRATION
  {
    id: "platform-administration",
    label: "Administration",
    icon: "tool",
    route: "/platform/administration/audit-logs",
    accountTypes: ["platform"],
    permissions: ["platform.admin.view"],
    defaultItemId: "platform-admin-audit-logs",

    sections: [
      {
        id: "platform-administration-main",
        title: "ADMINISTRATION",

        items: [
          {
            id: "platform-admin-audit-logs",
            label: "Audit Logs",
            icon: "file-text",
            route: "/platform/administration/audit-logs",
            description: "Platform administration audit trail.",
            accountTypes: ["platform"],
            permissions: ["platform.admin.audit"],
          },
          {
            id: "platform-admin-system-health",
            label: "System Health",
            icon: "heart",
            route: "/platform/administration/system-health",
            description: "Platform system health and uptime monitoring.",
            accountTypes: ["platform"],
            permissions: ["platform.admin.health"],
          },
        ],
      },
    ],
  },
];
