import {
  Bell,
  BookOpen,
  CalendarDays,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  FileBadge,
  FileText,
  GraduationCap,
  IndianRupee,
  LayoutDashboard,
  MessageSquareText,
  SlidersHorizontal,
  UserRound,
  Wallet,
} from "lucide-react";
import type { NavigationAreaConfig } from "./navigation.types";

/**
 * Student-facing workspace navigation.
 *
 * The primary sidebar separates the student's work into familiar ERP areas.
 * The contextual sidebar then shows the pages belonging to the selected area.
 * These entries are intentionally student-facing and do not expose institution
 * administration screens. Services that are not implemented yet continue to
 * use the existing student service availability page.
 */
export const studentNavigation: NavigationAreaConfig[] = [
  // OVERVIEW
  {
    id: "student",
    label: "Overview",
    icon: LayoutDashboard,
    route: "/institution/student/dashboard",
    accountTypes: ["institution"],
    permissions: ["student.dashboard.view"],
    defaultItemId: "student-overview",
    sections: [
      {
        id: "overview",
        title: "OVERVIEW",
        items: [
          {
            id: "student-overview",
            label: "Overview",
            icon: LayoutDashboard,
            route: "/institution/student/dashboard",
            description: "Your student identity and current academic registration.",
            accountTypes: ["institution"],
            permissions: ["student.dashboard.view"],
          },
        ],
      },
    ],
  },

  // ACADEMIC
  {
    id: "academic",
    label: "Academic",
    icon: BookOpen,
    route: "/institution/student/programme",
    accountTypes: ["institution"],
    defaultItemId: "student-programme",
    sections: [
      {
        id: "academic-record",
        title: "MY ACADEMICS",
        items: [
          {
            id: "student-programme",
            label: "My Programme & Curriculum",
            icon: GraduationCap,
            route: "/institution/student/programme",
            description: "View your programme, curriculum and academic progress.",
            accountTypes: ["institution"],
          },
          {
            id: "student-subject-registration",
            label: "Subject Registration",
            icon: BookOpen,
            route: "/institution/student/subject-registration",
            description: "Review your registered subjects and course selections.",
            accountTypes: ["institution"],
          },
          {
            id: "student-academic-calendar",
            label: "Academic Calendar",
            icon: CalendarDays,
            route: "/institution/student/academic-calendar",
            description: "View important academic dates, holidays and events.",
            accountTypes: ["institution"],
          },
          {
            id: "student-learning-materials",
            label: "Assignments & Learning Materials",
            icon: FileText,
            route: "/institution/student/learning-materials",
            description: "Access course materials, assignments and submissions.",
            accountTypes: ["institution"],
          },
          {
            id: "student-timetable",
            label: "Timetable",
            icon: CalendarClock,
            route: "/institution/student/timetable",
            description: "View your class timetable and scheduled sessions.",
            accountTypes: ["institution"],
          },
        ],
      },
    ],
  },

  // ATTENDANCE
  {
    id: "attendance",
    label: "Attendance",
    icon: ClipboardCheck,
    route: "/institution/student/attendance",
    accountTypes: ["institution"],
    defaultItemId: "student-attendance",
    sections: [
      {
        id: "attendance-records",
        title: "MY ATTENDANCE",
        items: [
          {
            id: "student-attendance",
            label: "Attendance Summary",
            icon: ClipboardCheck,
            route: "/institution/student/attendance",
            description: "Review your attendance records and subject-wise summaries.",
            accountTypes: ["institution"],
          },
          {
            id: "student-leave",
            label: "Apply for Leave",
            icon: CalendarDays,
            route: "/institution/student/leave",
            description: "Submit leave applications and track institutional decisions.",
            accountTypes: ["institution"],
          },
        ],
      },
    ],
  },

  // EXAMINATION
  {
    id: "examinations",
    label: "Examination",
    icon: ClipboardList,
    route: "/institution/student/examinations",
    accountTypes: ["institution"],
    defaultItemId: "student-examinations",
    sections: [
      {
        id: "examination-records",
        title: "EXAMINATIONS",
        items: [
          {
            id: "student-examinations",
            label: "Examinations & Results",
            icon: ClipboardList,
            route: "/institution/student/examinations",
            description: "View examination schedules, hall tickets and published results.",
            accountTypes: ["institution"],
          },
        ],
      },
    ],
  },

  // FINANCE
  {
    id: "finance",
    label: "Finance",
    icon: IndianRupee,
    route: "/institution/student/fees",
    accountTypes: ["institution"],
    defaultItemId: "student-fees",
    sections: [
      {
        id: "student-finance",
        title: "MY FEES",
        items: [
          {
            id: "student-fees",
            label: "Fees & Payments",
            icon: Wallet,
            route: "/institution/student/fees",
            description: "Review fee dues, payment history and receipts.",
            accountTypes: ["institution"],
          },
        ],
      },
    ],
  },

  // STUDENT SERVICES
  {
    id: "student-services",
    label: "Student Services",
    icon: FileBadge,
    route: "/institution/student/documents",
    accountTypes: ["institution"],
    defaultItemId: "student-documents",
    sections: [
      {
        id: "student-support",
        title: "STUDENT SERVICES",
        items: [
          {
            id: "student-documents",
            label: "Certificates & Documents",
            icon: FileBadge,
            route: "/institution/student/documents",
            description: "Request and access student certificates and documents.",
            accountTypes: ["institution"],
          },
          {
            id: "student-notices",
            label: "Notices & Announcements",
            icon: Bell,
            route: "/institution/student/notices",
            description: "Read published institution notices and academic announcements.",
            accountTypes: ["institution"],
          },
          {
            id: "student-notification-center",
            label: "Notification Centre",
            icon: Bell,
            route: "/institution/notifications",
            description: "View your personal ERP notifications, mark items read, and open updates.",
            accountTypes: ["institution"],
          },
          {
            id: "student-notification-preferences",
            label: "Notification Preferences",
            icon: SlidersHorizontal,
            route: "/institution/notifications/preferences",
            description: "Manage your in-app and email notification preferences.",
            accountTypes: ["institution"],
          },
          {
            id: "student-grievances",
            label: "Grievances & Requests",
            icon: MessageSquareText,
            route: "/institution/student/requests",
            description: "Submit and track student service requests.",
            accountTypes: ["institution"],
          },
        ],
      },
    ],
  },

  // MY PROFILE
  {
    id: "student-profile",
    label: "My Profile",
    icon: UserRound,
    route: "/institution/student/profile",
    accountTypes: ["institution"],
    defaultItemId: "student-profile",
    sections: [
      {
        id: "personal-information",
        title: "MY ACCOUNT",
        items: [
          {
            id: "student-profile",
            label: "My Profile",
            icon: UserRound,
            route: "/institution/student/profile",
            description: "View your personal, contact and student identity information.",
            accountTypes: ["institution"],
          },
        ],
      },
    ],
  },
];
