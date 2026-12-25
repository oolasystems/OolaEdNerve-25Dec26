export const ROUTE_PATHS = {
  root: "/",
  login: "/login",
  mfaChallenge: "/mfa-challenge",

  institution: {
    root: "/institution",
    dashboard: "/institution/dashboard",
    studentDashboard: "/institution/student/dashboard",
    security: "/institution/security",
    profile: "/institution/profile",
    academicUnits: "/institution/academic-units",
    users: "/institution/users",
    students: "/institution/students",
    access: "/institution/access",
    roles: "/institution/access/roles",
    assignments: "/institution/access/assignments",
    finance: {
      root: "/institution/finance",
      structures: "/institution/finance/structures",
      configuration: "/institution/finance/configuration",
      ledger: "/institution/finance/ledger",
      receipts: "/institution/finance/receipts",
      accounting: "/institution/finance/accounting",
      budgets: "/institution/finance/budgets",
    },
    attendance: {
      root: "/institution/attendance",
      timetable: "/institution/attendance/timetable",
      mark: "/institution/attendance/mark",
      summary: "/institution/attendance/summary",
    },
    examinations: {
      root: "/institution/examinations",
      list: "/institution/examinations",
      detail: "/institution/examinations/:examId",
      marks: "/institution/examinations/marks",
      results: "/institution/examinations/results",
      hallTickets: "/institution/examinations/hall-tickets",
      revaluation: "/institution/examinations/revaluation",
      bank: "/institution/examinations/bank",
      papers: "/institution/examinations/papers",
      paperTemplates: "/institution/examinations/paper-templates",
      paperPrint: "/institution/examinations/papers/:paperId",
      credentials: "/institution/examinations/credentials",
      setup: "/institution/examinations/setup",
      myDuties: "/institution/examinations/my-duties",
      infrastructure: "/institution/examinations/infrastructure",
      ordinances: "/institution/examinations/ordinances",
      schemes: "/institution/examinations/schemes",
    },
    admissions: {
      root: "/institution/admissions",
      overview: "/institution/admissions/overview",
      applications: "/institution/admissions/applications",
      eligibility: "/institution/admissions/eligibility",
      intakes: "/institution/admissions/intakes",
      forms: "/institution/admissions/forms",
      qualifyingRoutes: "/institution/admissions/qualifying-routes",
    },
    academic: {
      root: "/institution/academic",
      programmes: "/institution/academic/programmes",
      subjects: "/institution/academic/subjects",
      sessions: "/institution/academic/sessions",
      syllabi: "/institution/academic/syllabi",
      syllabusCreate: "/institution/academic/syllabi/new",
      syllabusView: (syllabusId: number | string) =>
        `/institution/academic/syllabi/${syllabusId}`,
      syllabusEdit: (syllabusId: number | string) =>
        `/institution/academic/syllabi/${syllabusId}/edit`,
      electiveGroups: "/institution/academic/elective-groups",
      programmeSubjects: (programmeId: number | string) =>
        `/institution/academic/programmes/${programmeId}/subjects`,
      programmeCourseStructure: (programmeId: number | string) =>
        `/institution/academic/programmes/${programmeId}/course-structure`,
      visitingFaculty: "/institution/academic/visiting-faculty",
    },
    notifications: {
      root: "/institution/notifications",
      center: "/institution/notifications",
      preferences: "/institution/notifications/preferences",
      templates: "/institution/notifications/templates",
      deliveries: "/institution/notifications/deliveries",
    },
  },

  platform: {
    root: "/platform",
    dashboard: "/platform/dashboard",
    security: "/platform/security",

    institutions: {
      directory: "/platform/institutions",
      create: "/platform/institutions/create",
      details: (institutionId: number | string) =>
        `/platform/institutions/${institutionId}`,
    },

    users: "/platform/users",
    access: "/platform/access",
    configuration: "/platform/configuration",
    administration: "/platform/administration",
    notifications: {
      root: "/platform/notifications",
      center: "/platform/notifications",
    },
  },
} as const;
