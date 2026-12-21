
/**
 * Institution Administration navigation for mobile.
 *
 * Visibility is driven by effective permission codes returned by the API;
 * backend authorization remains authoritative for every protected endpoint.
 * Simplified from ednerve-web for mobile: flat areas with collapsible sections.
 */

import type { NavigationAreaConfig } from "./navigation.types";

export const institutionNavigation: NavigationAreaConfig[] = [
  // 1. OVERVIEW / DASHBOARD
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "layout-dashboard",
    route: "/dashboard",
    accountTypes: ["institution"],
    permissions: ["institution_users.view"],
    defaultItemId: "institution-overview",

    sections: [
      {
        id: "institution",
        title: "INSTITUTION",

        items: [
          {
            id: "institution-overview",
            label: "Dashboard",
            icon: "layout-dashboard",
            route: "/dashboard",
            description: "Consolidated snapshot of your institution.",
            accountTypes: ["institution"],
            permissions: ["institution_users.view"],
          },
        ],
      },
    ],
  },

  // 2. INSTITUTION PROFILE
  {
    id: "institution",
    label: "Institution",
    icon: "building-2",
    route: "/institution/profile",
    accountTypes: ["institution"],
    permissions: ["institution.settings.view"],
    defaultItemId: "institution-profile",

    sections: [
      {
        id: "profile",
        title: "PROFILE",

        items: [
          {
            id: "institution-profile",
            label: "Institution Profile",
            icon: "building-2",
            route: "/institution/profile",
            description: "Institutional contact details, address, and profile settings.",
            accountTypes: ["institution"],
            permissions: ["institution.settings.view"],
          },
          {
            id: "institution-security",
            label: "Security & Access",
            icon: "shield-check",
            route: "/institution/security",
            description: "Account security, sessions, MFA, and audit integrity.",
            accountTypes: ["institution"],
            permissions: ["institution.settings.manage"],
          },
        ],
      },
    ],
  },

  // 3. ACADEMIC
  {
    id: "academic",
    label: "Academic",
    icon: "book-open",
    route: "/academics",
    accountTypes: ["institution"],
    permissions: ["academic.programmes.view"],
    defaultItemId: "academic-programmes",

    sections: [
      {
        id: "academic-structure",
        collapsible: true,
        title: "ACADEMIC STRUCTURE",

        items: [
          {
            id: "academic-units",
            label: "Academic Setup",
            icon: "layout-grid",
            route: "/academics/units",
            description: "Faculties, schools, and academic units.",
            accountTypes: ["institution"],
            permissions: ["academic_units.view"],
          },
          {
            id: "academic-sessions",
            label: "Academic Sessions",
            icon: "calendar-days",
            route: "/academics/sessions",
            description: "Academic years, sessions, and semesters.",
            accountTypes: ["institution"],
            permissions: ["academic.sessions.view"],
          },
          {
            id: "academic-calendar",
            label: "Academic Calendar",
            icon: "calendar-clock",
            route: "/academics/calendar",
            description: "Academic activities, holidays, and important dates.",
            accountTypes: ["institution"],
            permissions: ["academic.sessions.view"],
          },
        ],
      },
      {
        id: "programmes-curriculum",
        collapsible: true,
        title: "PROGRAMMES & CURRICULUM",

        items: [
          {
            id: "academic-subjects",
            label: "Subjects",
            icon: "book-open",
            route: "/academics/subjects",
            description: "Subject codes, names, credits, and classifications.",
            accountTypes: ["institution"],
            permissions: ["academic.subjects.view"],
          },
          {
            id: "academic-programmes",
            label: "Programmes",
            icon: "graduation-cap",
            route: "/academics/programmes",
            description: "Degree programmes, duration, structure, and eligibility.",
            accountTypes: ["institution"],
            permissions: ["academic.programmes.view"],
          },
          {
            id: "academic-syllabi",
            label: "Curriculum & Syllabus",
            icon: "file-text",
            route: "/academics/syllabi",
            description: "Curriculum structures and semester subject mappings.",
            accountTypes: ["institution"],
            permissions: ["academic.syllabi.view"],
          },
          {
            id: "academic-elective-groups",
            label: "Elective Groups",
            icon: "list-checks",
            route: "/academics/elective-groups",
            description: "Elective subject groups and selection rules.",
            accountTypes: ["institution"],
            permissions: ["academic.elective_groups.view"],
          },
        ],
      },
      {
        id: "academic-operations",
        collapsible: true,
        title: "ACADEMIC OPERATIONS",

        items: [
          {
            id: "academic-sections",
            label: "Sections & Batches",
            icon: "layout-grid",
            route: "/academics/sections",
            description: "Student batches, sections, and groups.",
            accountTypes: ["institution"],
            permissions: ["academic.sessions.view"],
          },
          {
            id: "academic-subject-registrations",
            label: "Subject Registration",
            icon: "clipboard-list",
            route: "/academics/subject-registrations",
            description: "Student subject registrations and adjustments.",
            accountTypes: ["institution"],
            permissions: ["academic.programmes.view"],
          },
          {
            id: "academic-faculty-workload",
            label: "Teaching & Workload",
            icon: "briefcase",
            route: "/academics/faculty-workload",
            description: "Faculty assignments and teaching responsibilities.",
            accountTypes: ["institution"],
            permissions: ["academic.programmes.view"],
          },
          {
            id: "academic-lesson-plans",
            label: "Lesson Plans",
            icon: "file-text",
            route: "/academics/lesson-plans",
            description: "Teaching plans and syllabus coverage tracking.",
            accountTypes: ["institution"],
            permissions: ["academic.programmes.view"],
          },
        ],
      },
    ],
  },

  // 4. FINANCE
  {
    id: "finance",
    label: "Finance",
    icon: "indian-rupee",
    route: "/finance",
    accountTypes: ["institution"],
    permissions: ["finance.view"],
    defaultItemId: "finance-structures",

    sections: [
      {
        id: "finance",
        title: "FINANCE",

        items: [
          {
            id: "finance-structures",
            label: "Fee Structures",
            icon: "layers",
            route: "/finance/structures",
            description: "Fee heads, programme fee schedules, and charges.",
            accountTypes: ["institution"],
            permissions: ["finance.view"],
          },
          {
            id: "finance-ledger",
            label: "Student Ledgers",
            icon: "wallet",
            route: "/finance/ledger",
            description: "Student financial ledgers, payments, and outstanding balances.",
            accountTypes: ["institution"],
            permissions: ["finance.view"],
          },
          {
            id: "finance-receipts",
            label: "Receipts",
            icon: "receipt",
            route: "/finance/receipts",
            description: "Recorded student payments and transaction details.",
            accountTypes: ["institution"],
            permissions: ["finance.view"],
          },
          {
            id: "finance-accounting",
            label: "Accounting & General Ledger",
            icon: "calculator",
            route: "/finance/accounting",
            description: "Chart of accounts, journal entries, and trial balance.",
            accountTypes: ["institution"],
            permissions: ["finance.accounting.view"],
          },
          {
            id: "finance-budgets",
            label: "Budget Management",
            icon: "piggy-bank",
            route: "/finance/budgets",
            description: "Institutional budgets and approvals.",
            accountTypes: ["institution"],
            permissions: ["finance.budgets.view"],
          },
          {
            id: "finance-procurement",
            label: "Procurement",
            icon: "truck",
            route: "/finance/procurement",
            description: "Suppliers, purchase requisitions, and purchase orders.",
            accountTypes: ["institution"],
            permissions: ["finance.procurement.view"],
          },
          {
            id: "finance-inventory",
            label: "Stock Inventory",
            icon: "boxes",
            route: "/finance/inventory",
            description: "Inventory items, warehouses, and stock balances.",
            accountTypes: ["institution"],
            permissions: ["finance.inventory.view"],
          },
          {
            id: "finance-gst",
            label: "GST Management",
            icon: "file-spreadsheet",
            route: "/finance/gst",
            description: "GST documents and tax summaries.",
            accountTypes: ["institution"],
            permissions: ["finance.gst.view"],
          },
        ],
      },
    ],
  },

  // 5. PEOPLE
  {
    id: "users",
    label: "People",
    icon: "users",
    route: "/users",
    accountTypes: ["institution"],
    permissions: ["institution_users.view"],
    defaultItemId: "institution-users",

    sections: [
      {
        id: "users",
        title: "PEOPLE",

        items: [
          {
            id: "institution-users",
            label: "Institution Users",
            icon: "users",
            route: "/users",
            description: "Institution user accounts, roles, and access coverage.",
            accountTypes: ["institution"],
            permissions: ["institution_users.view"],
          },
          {
            id: "students",
            label: "Students",
            icon: "graduation-cap",
            route: "/users/students",
            description: "Student profiles, academic history, and enrolment status.",
            accountTypes: ["institution"],
            permissions: ["students.view"],
          },
          {
            id: "student-mentoring",
            label: "Student Mentoring",
            icon: "handshake",
            route: "/users/mentoring",
            description: "Mentor assignments, guardian contacts, and follow-ups.",
            accountTypes: ["institution"],
            permissions: ["mentoring.view"],
          },
        ],
      },
    ],
  },

  // 6. ACCESS
  {
    id: "access",
    label: "Access",
    icon: "key-round",
    route: "/access",
    accountTypes: ["institution"],
    // Each item is individually permission-gated.
    defaultItemId: "access-roles",

    sections: [
      {
        id: "access",
        title: "ACCESS",

        items: [
          {
            id: "access-roles",
            label: "Role Catalogue",
            icon: "key-round",
            route: "/access/roles",
            description: "Institution roles available for assignment.",
            accountTypes: ["institution"],
            permissions: ["roles.view"],
          },
          {
            id: "access-assignments",
            label: "Role Assignments",
            icon: "clipboard-list",
            route: "/access/assignments",
            description: "Assign and revoke institution-level roles.",
            accountTypes: ["institution"],
            permissions: ["role_assignments.view"],
          },
          {
            id: "access-security",
            label: "Security & MFA",
            icon: "shield-check",
            route: "/access/security",
            description: "Authenticator setup, recovery codes, and active sessions.",
            accountTypes: ["institution"],
            permissions: ["institution.settings.manage"],
          },
        ],
      },
    ],
  },

  // 7. ADMISSIONS
  {
    id: "admissions",
    label: "Admissions",
    icon: "clipboard-check",
    route: "/admissions",
    accountTypes: ["institution"],
    permissions: ["admissions.applications.view"],
    defaultItemId: "admissions-overview",

    sections: [
      {
        id: "admissions",
        title: "ADMISSIONS",

        items: [
          {
            id: "admissions-overview",
            label: "Overview",
            icon: "layout-dashboard",
            route: "/admissions/overview",
            description: "Applications, pending reviews, and intake capacity.",
            accountTypes: ["institution"],
            permissions: ["admissions.applications.view"],
          },
          {
            id: "admissions-intakes",
            label: "Intakes",
            icon: "calendar-days",
            route: "/admissions/intakes",
            description: "Programme admission windows and application fees.",
            accountTypes: ["institution"],
            permissions: ["admissions.intakes.view"],
          },
          {
            id: "admissions-applications",
            label: "Applications",
            icon: "clipboard-check",
            route: "/admissions/applications",
            description: "Review applications and record admission decisions.",
            accountTypes: ["institution"],
            permissions: ["admissions.applications.view"],
          },
          {
            id: "admissions-merit",
            label: "Selection & Merit",
            icon: "award",
            route: "/admissions/merit",
            description: "Selection weightages and merit lists.",
            accountTypes: ["institution"],
            permissions: ["admissions.selection.manage"],
          },
        ],
      },
    ],
  },

  // 8. ATTENDANCE
  {
    id: "attendance",
    label: "Attendance",
    icon: "calendar-days",
    route: "/attendance",
    accountTypes: ["institution"],
    permissions: ["attendance.view"],
    defaultItemId: "attendance-mark",

    sections: [
      {
        id: "attendance",
        title: "ATTENDANCE",

        items: [
          {
            id: "attendance-timetable",
            label: "Timetable",
            icon: "layout-grid",
            route: "/attendance/timetable",
            description: "Weekly class schedules by programme and section.",
            accountTypes: ["institution"],
            permissions: ["timetable.view"],
          },
          {
            id: "attendance-mark",
            label: "Mark Attendance",
            icon: "clipboard-check",
            route: "/attendance/mark",
            description: "Record present, late, or absent for enrolled students.",
            accountTypes: ["institution"],
            permissions: ["attendance.mark"],
          },
          {
            id: "attendance-summary",
            label: "Summaries",
            icon: "chart-bar",
            route: "/attendance/summary",
            description: "Student attendance percentages by subject.",
            accountTypes: ["institution"],
            permissions: ["attendance.view"],
          },
        ],
      },
    ],
  },

  // 9. EXAMINATIONS
  {
    id: "examinations",
    label: "Examinations",
    icon: "clipboard-list",
    route: "/examinations",
    accountTypes: ["institution"],
    permissions: ["examinations.view"],
    defaultItemId: "examinations-list",

    sections: [
      {
        id: "exam-planning-setup",
        collapsible: true,
        title: "EXAM PLANNING & SETUP",

        items: [
          {
            id: "examinations-list",
            label: "Exams",
            icon: "clipboard-list",
            route: "/examinations",
            description: "Create and manage examinations.",
            accountTypes: ["institution"],
            permissions: ["examinations.view"],
          },
          {
            id: "examinations-schemes",
            label: "Assessment Schemes",
            icon: "layers-3",
            route: "/examinations/schemes",
            description: "Assessment components and weightages.",
            accountTypes: ["institution"],
            permissions: ["examinations.view"],
          },
          {
            id: "examinations-ordinances",
            label: "Ordinances",
            icon: "scroll-text",
            route: "/examinations/ordinances",
            description: "Grading bands and passing criteria.",
            accountTypes: ["institution"],
            permissions: ["examinations.view"],
          },
        ],
      },
      {
        id: "question-paper-management",
        collapsible: true,
        title: "QUESTION PAPER MANAGEMENT",

        items: [
          {
            id: "examinations-question-bank",
            label: "Question Bank",
            icon: "book-open-check",
            route: "/examinations/bank",
            description: "Subject-wise examination questions.",
            accountTypes: ["institution"],
            permissions: ["question_bank.view"],
          },
          {
            id: "examinations-paper-templates",
            label: "Paper Templates",
            icon: "list-checks",
            route: "/examinations/paper-templates",
            description: "Reusable examination paper templates.",
            accountTypes: ["institution"],
            permissions: ["question_bank.view"],
          },
          {
            id: "examinations-question-papers",
            label: "Question Papers",
            icon: "layers-3",
            route: "/examinations/papers",
            description: "Prepare and approve examination question papers.",
            accountTypes: ["institution"],
            permissions: ["question_bank.view"],
          },
        ],
      },
      {
        id: "examination-operations",
        collapsible: true,
        title: "EXAMINATION OPERATIONS",

        items: [
          {
            id: "examinations-duty-roster",
            label: "Duty Roster",
            icon: "users",
            route: "/examinations/duty-roster",
            description: "Assign examination duties and invigilation rosters.",
            accountTypes: ["institution"],
            permissions: ["examinations.manage"],
          },
          {
            id: "examinations-my-duties",
            label: "My Duties",
            icon: "calendar-days",
            route: "/examinations/my-duties",
            description: "View published duty assignments.",
            accountTypes: ["institution"],
            permissions: ["examinations.view"],
          },
          {
            id: "examinations-hall-tickets",
            label: "Hall Tickets",
            icon: "printer",
            route: "/examinations/hall-tickets",
            description: "Generate student hall tickets.",
            accountTypes: ["institution"],
            permissions: ["examinations.view"],
          },
        ],
      },
      {
        id: "evaluation-results",
        collapsible: true,
        title: "EVALUATION & RESULTS",

        items: [
          {
            id: "examinations-marks",
            label: "Marks Entry",
            icon: "clipboard-check",
            route: "/examinations/marks",
            description: "Record component-wise examination marks.",
            accountTypes: ["institution"],
            permissions: ["examinations.record_marks"],
          },
          {
            id: "examinations-results",
            label: "Results",
            icon: "chart-bar",
            route: "/examinations/results",
            description: "Subject-wise examination outcomes.",
            accountTypes: ["institution"],
            permissions: ["examinations.view"],
          },
          {
            id: "examinations-credentials",
            label: "Credentials",
            icon: "award",
            route: "/examinations/credentials",
            description: "Digitally signed academic credentials and certificates.",
            accountTypes: ["institution"],
            permissions: ["examinations.view"],
          },
        ],
      },
    ],
  },

  // 10. NOTIFICATIONS
  {
    id: "notifications",
    label: "Notifications",
    icon: "bell",
    route: "/notifications",
    accountTypes: ["institution"],
    defaultItemId: "notifications-centre",

    sections: [
      {
        id: "notifications-main",
        title: "NOTIFICATIONS",

        items: [
          {
            id: "notifications-centre",
            label: "Notification Centre",
            icon: "bell",
            route: "/notifications",
            description: "Review all in-app notifications.",
            accountTypes: ["institution"],
          },
          {
            id: "notifications-preferences",
            label: "Preferences",
            icon: "settings",
            route: "/notifications/preferences",
            description: "Personal notification channel preferences.",
            accountTypes: ["institution"],
          },
          {
            id: "notifications-templates",
            label: "Templates",
            icon: "file-text",
            route: "/notifications/templates",
            description: "Institution-branded notification templates.",
            accountTypes: ["institution"],
            permissions: ["notifications.templates.manage"],
          },
          {
            id: "notifications-deliveries",
            label: "Delivery Logs",
            icon: "scroll-text",
            route: "/notifications/deliveries",
            description: "Monitor delivery status and retry failures.",
            accountTypes: ["institution"],
            permissions: ["notifications.deliveries.view"],
          },
        ],
      },
    ],
  },
];
