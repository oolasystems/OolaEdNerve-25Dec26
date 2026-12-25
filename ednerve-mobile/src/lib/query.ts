import { QueryClient } from "@tanstack/react-query";

import {
  getApiErrorStatus,
  getRetryAfterSeconds,
} from "@/lib/api-error";

export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  const status = getApiErrorStatus(error);

  if (
    status === 401 ||
    status === 403 ||
    status === 429 ||
    (status !== undefined && status >= 400 && status < 500)
  ) {
    return false;
  }

  return failureCount < 2;
}

export function getRetryDelay(
  attemptIndex: number,
  error: unknown,
): number {
  const retryAfter = getRetryAfterSeconds(error);

  if (retryAfter) {
    return Math.min(retryAfter * 1000, 30_000);
  }

  return Math.min(1000 * 2 ** attemptIndex, 30_000);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: shouldRetryQuery,
      retryDelay: getRetryDelay,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  student: {
    profile: ["student", "profile"] as const,
    academic: ["student", "academic"] as const,
    calendar: ["student", "calendar"] as const,
    timetable: ["student", "timetable"] as const,
    attendance: ["student", "attendance"] as const,
    examinations: ["student", "examinations"] as const,
    hallTicket: (examId: number) => ["student", "hall-ticket", examId] as const,
    finance: ["student", "finance"] as const,
    revaluations: ["student", "revaluations"] as const,
    paymentOrder: (id: number) => ["student", "payment-order", id] as const,
    services: ["student", "services"] as const,
    leave: ["student", "leave"] as const,
  },
  notifications: {
    list: ["notifications", "list"] as const,
    notificationsList: (status: string, q: string) => ["notifications", "list", status, q] as const,
    preferences: ["notifications", "preferences"] as const,
    preferencesSave: ["notifications", "preferences", "save"] as const,
  },
  applicant: {
    profile: ["applicant", "profile"] as const,
    intakes: ["applicant", "intakes"] as const,
    applications: ["applicant", "applications"] as const,
    application: (id: number) => ["applicant", "applications", id] as const,
    form: (id: number) => ["applicant", "form", id] as const,
    offers: ["applicant", "offers"] as const,
    qualifications: (id: number) => ["applicant", "applications", id, "qualifications"] as const,
    entranceExams: (id: number) => ["applicant", "applications", id, "entrance-exams"] as const,
  },
  institution: {
    profile: ["institution", "profile"] as const,
    users: ["institution", "users"] as const,
    user: (id: number) => ["institution", "users", id] as const,
    roles: ["institution", "roles"] as const,
    assignments: ["institution", "assignments"] as const,
    dashboard: ["institution", "dashboard"] as const,
    mfa: ["institution", "mfa"] as const,
    mfaTokens: ["institution", "mfa-tokens"] as const,
  } as const,
  academic: {
    faculties: ["academic", "faculties"] as const,
    schools: ["academic", "schools"] as const,
    units: ["academic", "units"] as const,
    sessions: ["academic", "sessions"] as const,
    calendar: ["academic", "calendar"] as const,
    subjects: ["academic", "subjects"] as const,
    programmes: ["academic", "programmes"] as const,
    syllabi: ["academic", "syllabi"] as const,
    electiveGroups: ["academic", "elective-groups"] as const,
    sections: ["academic", "sections"] as const,
    subjectRegistrations: ["academic", "subject-registrations"] as const,
    facultyWorkload: ["academic", "faculty-workload"] as const,
    lessonPlans: ["academic", "lesson-plans"] as const,
  } as const,
} as const;

export function resetQueryClient(): void {
  queryClient.clear();
}