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
    services: ["student", "services"] as const,
    leave: ["student", "leave"] as const,
  },
  notifications: {
    list: ["notifications", "list"] as const,
    notificationsList: (status: string, q: string) => ["notifications", "list", status, q] as const,
    preferences: ["notifications", "preferences"] as const,
  },
} as const;

export function resetQueryClient(): void {
  queryClient.clear();
}