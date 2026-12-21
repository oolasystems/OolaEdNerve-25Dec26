
/**
 * Student-facing navigation for mobile.
 *
 * The sidebar separates the student's work into familiar ERP areas.
 * These entries are student-facing and do not expose institution
 * administration screens.
 */

import type { NavigationAreaConfig } from "./navigation.types";

export const studentNavigation: NavigationAreaConfig[] = [
  // OVERVIEW
  {
    id: "student",
    label: "Overview",
    icon: "layout-dashboard",
    route: "/dashboard",
    accountTypes: ["student"],
    defaultItemId: "student-overview",

    sections: [
      {
        id: "overview",
        title: "OVERVIEW",

        items: [
          {
            id: "student-overview",
            label: "Dashboard",
            icon: "layout-dashboard",
            route: "/dashboard",
            description: "Your student identity and current academic registration.",
            accountTypes: ["student"],
          },
        ],
      },
    ],
  },

  // ACADEMIC
  {
    id: "academic",
    label: "Academic",
    icon: "book-open",
    route: "/programme",
    accountTypes: ["student"],
    defaultItemId: "student-programme",

    sections: [
      {
        id: "academic-record",
        title: "MY ACADEMICS",

        items: [
          {
            id: "student-programme",
            label: "My Programme & Curriculum",
            icon: "graduation-cap",
            route: "/programme",
            description: "View your programme, curriculum and academic progress.",
            accountTypes: ["student"],
          },
          {
            id: "student-subject-registration",
            label: "Subject Registration",
            icon: "book-open",
            route: "/subject-registration",
            description: "Review your registered subjects and course selections.",
            accountTypes: ["student"],
          },
          {
            id: "student-academic-calendar",
            label: "Academic Calendar",
            icon: "calendar-days",
            route: "/calendar",
            description: "View important academic dates, holidays and events.",
            accountTypes: ["student"],
          },
          {
            id: "student-learning-materials",
            label: "Assignments & Learning Materials",
            icon: "file-text",
            route: "/academics",
            description: "Access course materials, assignments and submissions.",
            accountTypes: ["student"],
          },
          {
            id: "student-timetable",
            label: "Timetable",
            icon: "calendar-clock",
            route: "/timetable",
            description: "View your class timetable and scheduled sessions.",
            accountTypes: ["student"],
          },
        ],
      },
    ],
  },

  // ATTENDANCE
  {
    id: "attendance",
    label: "Attendance",
    icon: "clipboard-check",
    route: "/attendance",
    accountTypes: ["student"],
    defaultItemId: "student-attendance",

    sections: [
      {
        id: "attendance-records",
        title: "MY ATTENDANCE",

        items: [
          {
            id: "student-attendance",
            label: "Attendance Summary",
            icon: "clipboard-check",
            route: "/attendance",
            description: "Review your attendance records and subject-wise summaries.",
            accountTypes: ["student"],
          },
          {
            id: "student-leave",
            label: "Apply for Leave",
            icon: "calendar-days",
            route: "/leave",
            description: "Submit leave applications and track institutional decisions.",
            accountTypes: ["student"],
          },
        ],
      },
    ],
  },

  // EXAMINATION
  {
    id: "examinations",
    label: "Examination",
    icon: "clipboard-list",
    route: "/examinations",
    accountTypes: ["student"],
    defaultItemId: "student-examinations",

    sections: [
      {
        id: "examination-records",
        title: "EXAMINATIONS",

        items: [
          {
            id: "student-examinations",
            label: "Examinations & Results",
            icon: "clipboard-list",
            route: "/examinations",
            description: "View examination schedules, hall tickets and published results.",
            accountTypes: ["student"],
          },
        ],
      },
    ],
  },

  // FINANCE
  {
    id: "finance",
    label: "Finance",
    icon: "indian-rupee",
    route: "/finance",
    accountTypes: ["student"],
    defaultItemId: "student-fees",

    sections: [
      {
        id: "student-finance",
        title: "MY FEES",

        items: [
          {
            id: "student-fees",
            label: "Fees & Payments",
            icon: "wallet",
            route: "/finance",
            description: "Review fee dues, payment history and receipts.",
            accountTypes: ["student"],
          },
        ],
      },
    ],
  },

  // STUDENT SERVICES
  {
    id: "student-services",
    label: "Student Services",
    icon: "file-badge",
    route: "/documents",
    accountTypes: ["student"],
    defaultItemId: "student-documents",

    sections: [
      {
        id: "student-support",
        title: "STUDENT SERVICES",

        items: [
          {
            id: "student-documents",
            label: "Certificates & Documents",
            icon: "file-badge",
            route: "/documents",
            description: "Request certificates, transcripts and receipt copies, and track their status.",
            accountTypes: ["student"],
          },
          {
            id: "student-notices",
            label: "Notices & Announcements",
            icon: "bell",
            route: "/notices",
            description: "Read published institution notices and academic announcements.",
            accountTypes: ["student"],
          },
          {
            id: "student-notification-center",
            label: "Notification Centre",
            icon: "bell",
            route: "/notifications",
            description: "View your personal ERP notifications.",
            accountTypes: ["student"],
          },
          {
            id: "student-notification-preferences",
            label: "Notification Preferences",
            icon: "sliders-horizontal",
            route: "/notifications/preferences",
            description: "Manage your in-app and email notification preferences.",
            accountTypes: ["student"],
          },
          {
            id: "student-grievances",
            label: "Grievances & Requests",
            icon: "message-square",
            route: "/requests",
            description: "Submit and track student service requests.",
            accountTypes: ["student"],
          },
        ],
      },
    ],
  },

  // MY PROFILE
  {
    id: "student-profile",
    label: "My Profile",
    icon: "user-round",
    route: "/profile",
    accountTypes: ["student"],
    defaultItemId: "student-profile",

    sections: [
      {
        id: "personal-information",
        title: "MY ACCOUNT",

        items: [
          {
            id: "student-profile",
            label: "My Profile",
            icon: "user-round",
            route: "/profile",
            description: "View your personal, contact and student identity information.",
            accountTypes: ["student"],
          },
        ],
      },
    ],
  },
];
