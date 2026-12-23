
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { queryKeys } from "@/lib/query";
import { institutionApi } from "@/modules/institution/services/institution-service";
import type {
  AssignMentorInput,
  CreateRoleAssignmentInput,
  CreateUserInput,
  InstitutionStudentInput,
  ListUsersQuery,
  MfaConfirmInput,
  SaveInterventionInput,
  UpdateInstitutionProfileInput,
  UpdateUserInput,
} from "@/modules/institution/services/institution-service";

/* ======================================================
   PROFILE
   ====================================================== */

export function useInstitutionProfile() {
  return useQuery({
    queryKey: queryKeys.institution.profile,
    queryFn: institutionApi.getProfile,
  });
}

export function useUpdateInstitutionProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateInstitutionProfileInput) =>
      institutionApi.updateProfile(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.profile });
    },
  });
}

/* ======================================================
   USERS
   ====================================================== */

export function useInstitutionUsers(query: ListUsersQuery = {}) {
  return useQuery({
    queryKey: [...queryKeys.institution.users, query],
    queryFn: () => institutionApi.listUsers(query),
  });
}

export function useInstitutionUser(id: number) {
  return useQuery({
    queryKey: queryKeys.institution.user(id),
    queryFn: () => institutionApi.getUser(id),
    enabled: !!id,
  });
}

export function useCreateInstitutionUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUserInput) => institutionApi.createUser(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.users });
    },
  });
}

export function useUpdateInstitutionUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateUserInput }) =>
      institutionApi.updateUser(id, input),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.users });
      queryClient.invalidateQueries({
        queryKey: queryKeys.institution.user(id),
      });
    },
  });
}

export function useDeleteInstitutionUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => institutionApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.users });
    },
  });
}

/* ======================================================
   ROLES
   ====================================================== */

export function useInstitutionRoles() {
  return useQuery({
    queryKey: queryKeys.institution.roles,
    queryFn: institutionApi.listRoles,
  });
}

/* ======================================================
   ROLE ASSIGNMENTS
   ====================================================== */

export function useInstitutionRoleAssignments() {
  return useQuery({
    queryKey: queryKeys.institution.assignments,
    queryFn: institutionApi.listRoleAssignments,
  });
}

export function useCreateRoleAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRoleAssignmentInput) =>
      institutionApi.createRoleAssignment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.institution.assignments,
      });
    },
  });
}

export function useUpdateRoleAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: { id: number; input: Partial<CreateRoleAssignmentInput> }) =>
      institutionApi.updateRoleAssignment(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.institution.assignments,
      });
    },
  });
}

export function useDeleteRoleAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => institutionApi.deleteRoleAssignment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.institution.assignments,
      });
    },
  });
}

/* ======================================================
   SECURITY ALERTS
   ====================================================== */

export function useInstitutionSecurityAlerts() {
  return useQuery({
    queryKey: ["institution", "security-alerts"],
    queryFn: institutionApi.listSecurityAlerts,
  });
}

export function useAcknowledgeSecurityAlert() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => institutionApi.acknowledgeSecurityAlert(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["institution", "security-alerts"],
      });
    },
  });
}

/* ======================================================
   MFA / CURRENT-USER SESSIONS
   ====================================================== */

export function useMfaStatus() {
  return useQuery({
    queryKey: queryKeys.institution.mfa,
    queryFn: institutionApi.getMfaStatus,
  });
}

export function useEnrolMfa() {
  return useMutation({
    mutationFn: () => institutionApi.enrolMfa(),
  });
}

export function useConfirmMfa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MfaConfirmInput) => institutionApi.confirmMfa(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.mfa });
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.mfaTokens });
    },
  });
}

export function useRegenerateRecoveryCodes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => institutionApi.regenerateRecoveryCodes(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.mfa });
    },
  });
}

export function useDisableMfa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => institutionApi.disableMfa(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.mfa });
    },
  });
}

export function useMfaTokens() {
  return useQuery({
    queryKey: queryKeys.institution.mfaTokens,
    queryFn: institutionApi.listAuthTokens,
  });
}

export function useRevokeAuthToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => institutionApi.revokeAuthToken(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.mfaTokens });
    },
  });
}

export function useRevokeAllAuthTokens() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => institutionApi.revokeAllAuthTokens(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.institution.mfaTokens });
    },
  });
}

/* ======================================================
   STUDENTS (institution admin)
   ====================================================== */

export function useInstitutionStudents(query: { page?: number; per_page?: number; search?: string } = {}) {
  return useQuery({
    queryKey: [...queryKeys.institution.users, "students", query],
    queryFn: () => institutionApi.listStudents(query),
  });
}

export function useInstitutionStudent(id: number) {
  return useQuery({
    queryKey: [...queryKeys.institution.users, "student", id],
    queryFn: () => institutionApi.getStudent(id),
    enabled: !!id,
  });
}

export function useUpdateInstitutionStudent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<InstitutionStudentInput> }) =>
      institutionApi.updateStudent(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.institution.users, "students"] });
    },
  });
}

export function useUpdateInstitutionStudentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      institutionApi.updateStudentStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.institution.users, "students"] });
    },
  });
}

/* ======================================================
   MENTORING (institution admin)
   ====================================================== */

export function useMentoringAssignments() {
  return useQuery({
    queryKey: [...queryKeys.institution.users, "mentoring-assignments"],
    queryFn: institutionApi.listMentoringAssignments,
  });
}

export function useMentoringOptions() {
  return useQuery({
    queryKey: [...queryKeys.institution.users, "mentoring-options"],
    queryFn: institutionApi.getMentoringOptions,
  });
}

export function useAssignMentor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AssignMentorInput) => institutionApi.assignMentor(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.institution.users, "mentoring-assignments"] });
    },
  });
}

export function useMentoringReports() {
  return useQuery({
    queryKey: [...queryKeys.institution.users, "mentoring-reports"],
    queryFn: institutionApi.getMentoringReports,
  });
}

export function useMentoringInterventions() {
  return useQuery({
    queryKey: [...queryKeys.institution.users, "mentoring-interventions"],
    queryFn: institutionApi.listMentoringInterventions,
  });
}

export function useSaveMentoringIntervention() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveInterventionInput) => institutionApi.saveMentoringIntervention(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.institution.users, "mentoring-interventions"] });
    },
  });
}

export function useUpdateMentoringIntervention() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<SaveInterventionInput> }) =>
      institutionApi.updateMentoringIntervention(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...queryKeys.institution.users, "mentoring-interventions"] });
    },
  });
}
