
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { queryKeys } from "@/lib/query";
import { academicApi } from "@/modules/academic/services/academic-service";
import type {
  AcademicCalendarEvent,
  AcademicSection,
  AcademicSession,
  AcademicUnit,
  ElectiveGroup,
  Faculty,
  FacultyWorkload,
  LessonPlan,
  Programme,
  School,
  Subject,
  SubjectRegistration,
  Syllabus,
} from "@/modules/academic/services/academic-service";

/* ======================================================
   FACULTIES
   ====================================================== */

export function useAcademicFaculties() {
  return useQuery({
    queryKey: queryKeys.academic.faculties,
    queryFn: academicApi.listFaculties,
  });
}

export function useCreateAcademicFaculty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      status: "active" | "inactive";
    }) => academicApi.createFaculty(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.faculties });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schools });
    },
  });
}

export function useUpdateAcademicFaculty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: { code?: string; name?: string; status?: "active" | "inactive" };
    }) => academicApi.updateFaculty(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.faculties });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schools });
    },
  });
}

export function useDeleteAcademicFaculty() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteFaculty(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.faculties });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schools });
    },
  });
}

/* ======================================================
   SCHOOLS
   ====================================================== */

export function useAcademicSchools() {
  return useQuery({
    queryKey: queryKeys.academic.schools,
    queryFn: academicApi.listSchools,
  });
}

export function useCreateAcademicSchool() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      faculty_id: number | null;
      status: "active" | "inactive";
    }) => academicApi.createSchool(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schools });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
    },
  });
}

export function useUpdateAcademicSchool() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: {
        code?: string;
        name?: string;
        faculty_id?: number | null;
        status?: "active" | "inactive";
      };
    }) => academicApi.updateSchool(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schools });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
    },
  });
}

export function useDeleteAcademicSchool() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteSchool(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.schools });
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
    },
  });
}

/* ======================================================
   ACADEMIC UNITS
   ====================================================== */

export function useAcademicUnits() {
  return useQuery({
    queryKey: queryKeys.academic.units,
    queryFn: academicApi.listAcademicUnits,
  });
}

export function useCreateAcademicUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      unit_type: "department" | "school" | "centre" | "office" | "division";
      faculty_id: number | null;
      school_id: number | null;
      status: "active" | "inactive";
    }) => academicApi.createAcademicUnit(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
    },
  });
}

export function useUpdateAcademicUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        code: string;
        name: string;
        unit_type: "department" | "school" | "centre" | "office" | "division";
        faculty_id: number | null;
        school_id: number | null;
        status: "active" | "inactive";
      }>;
    }) => academicApi.updateAcademicUnit(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
    },
  });
}

export function useDeleteAcademicUnit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteAcademicUnit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.units });
    },
  });
}

/* ======================================================
   ACADEMIC SESSIONS
   ====================================================== */

export function useAcademicSessions() {
  return useQuery({
    queryKey: queryKeys.academic.sessions,
    queryFn: academicApi.listAcademicSessions,
  });
}

export function useCreateAcademicSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      name: string;
      code: string;
      start_date: string;
      end_date: string;
      status: "active" | "inactive" | "upcoming" | "completed";
      is_current?: boolean;
    }) => academicApi.createAcademicSession(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.sessions });
    },
  });
}

export function useUpdateAcademicSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        name: string;
        code: string;
        start_date: string;
        end_date: string;
        status: "active" | "inactive" | "upcoming" | "completed";
        is_current: boolean;
      }>;
    }) => academicApi.updateAcademicSession(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.sessions });
    },
  });
}

export function useDeleteAcademicSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteAcademicSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.sessions });
    },
  });
}

export function useActivateAcademicSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.activateAcademicSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.sessions });
    },
  });
}

/* ======================================================
   ACADEMIC CALENDAR
   ====================================================== */

export function useAcademicCalendar() {
  return useQuery({
    queryKey: queryKeys.academic.calendar,
    queryFn: academicApi.listAcademicCalendar,
  });
}

export function useCreateAcademicCalendar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      title: string;
      date: string;
      type: string;
      description?: string | null;
      status: "active" | "inactive";
    }) => academicApi.createAcademicCalendar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.calendar });
    },
  });
}

export function useUpdateAcademicCalendar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        title: string;
        date: string;
        type: string;
        description: string | null;
        status: "active" | "inactive";
      }>;
    }) => academicApi.updateAcademicCalendar(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.calendar });
    },
  });
}

export function useDeleteAcademicCalendar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteAcademicCalendar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.calendar });
    },
  });
}

/* ======================================================
   SUBJECTS
   ====================================================== */

export function useAcademicSubjects() {
  return useQuery({
    queryKey: queryKeys.academic.subjects,
    queryFn: academicApi.listSubjects,
  });
}

export function useCreateAcademicSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      credits?: number | null;
      status: "active" | "inactive";
    }) => academicApi.createSubject(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
    },
  });
}

export function useUpdateAcademicSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        code: string;
        name: string;
        credits: number | null;
        status: "active" | "inactive";
      }>;
    }) => academicApi.updateSubject(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
    },
  });
}

export function useDeleteAcademicSubject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteSubject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjects });
    },
  });
}

/* ======================================================
   PROGRAMMES
   ====================================================== */

export function useAcademicProgrammes() {
  return useQuery({
    queryKey: queryKeys.academic.programmes,
    queryFn: academicApi.listProgrammes,
  });
}

export function useCreateAcademicProgramme() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      duration_years?: number | null;
      status: "active" | "inactive";
    }) => academicApi.createProgramme(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.programmes });
    },
  });
}

export function useUpdateAcademicProgramme() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        code: string;
        name: string;
        duration_years: number | null;
        status: "active" | "inactive";
      }>;
    }) => academicApi.updateProgramme(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.programmes });
    },
  });
}

export function useDeleteAcademicProgramme() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteProgramme(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.programmes });
    },
  });
}

/* ======================================================
   SYLLABI
   ====================================================== */

export function useAcademicSyllabi() {
  return useQuery({
    queryKey: queryKeys.academic.syllabi,
    queryFn: academicApi.listSyllabi,
  });
}

export function useCreateAcademicSyllabus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      programme_id: number | null;
      session_id: number | null;
      title: string;
      status: "draft" | "submitted" | "approved" | "published" | "archived";
    }) => academicApi.createSyllabus(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.syllabi });
    },
  });
}

export function useUpdateAcademicSyllabus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        programme_id: number | null;
        session_id: number | null;
        title: string;
        status: "draft" | "submitted" | "approved" | "published" | "archived";
      }>;
    }) => academicApi.updateSyllabus(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.syllabi });
    },
  });
}

export function useDeleteAcademicSyllabus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteSyllabus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.syllabi });
    },
  });
}

/* ======================================================
   ELECTIVE GROUPS
   ====================================================== */

export function useAcademicElectiveGroups() {
  return useQuery({
    queryKey: queryKeys.academic.electiveGroups,
    queryFn: academicApi.listElectiveGroups,
  });
}

export function useCreateAcademicElectiveGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      programme_id: number | null;
      status: "active" | "inactive";
    }) => academicApi.createElectiveGroup(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.electiveGroups });
    },
  });
}

export function useUpdateAcademicElectiveGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        code: string;
        name: string;
        programme_id: number | null;
        status: "active" | "inactive";
      }>;
    }) => academicApi.updateElectiveGroup(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.electiveGroups });
    },
  });
}

export function useDeleteAcademicElectiveGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteElectiveGroup(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.electiveGroups });
    },
  });
}

/* ======================================================
   ACADEMIC SECTIONS
   ====================================================== */

export function useAcademicSections() {
  return useQuery({
    queryKey: queryKeys.academic.sections,
    queryFn: academicApi.listAcademicSections,
  });
}

export function useCreateAcademicSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      name: string;
      code?: string | null;
      session_id: number | null;
      programme_id: number | null;
      status: "active" | "inactive";
    }) => academicApi.createAcademicSection(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.sections });
    },
  });
}

export function useUpdateAcademicSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        name: string;
        code: string | null;
        session_id: number | null;
        programme_id: number | null;
        status: "active" | "inactive";
      }>;
    }) => academicApi.updateAcademicSection(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.sections });
    },
  });
}

export function useDeleteAcademicSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteAcademicSection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.sections });
    },
  });
}

/* ======================================================
   SUBJECT REGISTRATIONS
   ====================================================== */

export function useAcademicSubjectRegistrations() {
  return useQuery({
    queryKey: queryKeys.academic.subjectRegistrations,
    queryFn: academicApi.listSubjectRegistrations,
  });
}

export function useCreateAcademicSubjectRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      student_id: number | null;
      subject_id: number | null;
      session_id: number | null;
      status: "active" | "inactive" | "dropped" | "completed";
    }) => academicApi.createSubjectRegistration(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjectRegistrations });
    },
  });
}

export function useUpdateAcademicSubjectRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        student_id: number | null;
        subject_id: number | null;
        session_id: number | null;
        status: "active" | "inactive" | "dropped" | "completed";
      }>;
    }) => academicApi.updateSubjectRegistration(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjectRegistrations });
    },
  });
}

export function useDeleteAcademicSubjectRegistration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteSubjectRegistration(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.subjectRegistrations });
    },
  });
}

/* ======================================================
   FACULTY WORKLOAD
   ====================================================== */

export function useAcademicFacultyWorkload() {
  return useQuery({
    queryKey: queryKeys.academic.facultyWorkload,
    queryFn: academicApi.listFacultyWorkload,
  });
}

export function useCreateAcademicFacultyWorkload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      faculty_id: number | null;
      subject_id: number | null;
      session_id: number | null;
      status: "active" | "inactive";
    }) => academicApi.createFacultyWorkload(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.facultyWorkload });
    },
  });
}

export function useUpdateAcademicFacultyWorkload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        faculty_id: number | null;
        subject_id: number | null;
        session_id: number | null;
        status: "active" | "inactive";
      }>;
    }) => academicApi.updateFacultyWorkload(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.facultyWorkload });
    },
  });
}

export function useDeleteAcademicFacultyWorkload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteFacultyWorkload(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.facultyWorkload });
    },
  });
}

/* ======================================================
   LESSON PLANS
   ====================================================== */

export function useAcademicLessonPlans() {
  return useQuery({
    queryKey: queryKeys.academic.lessonPlans,
    queryFn: academicApi.listLessonPlans,
  });
}

export function useCreateAcademicLessonPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      subject_id: number | null;
      session_id: number | null;
      title: string;
      content?: string | null;
      status: "draft" | "published" | "archived";
    }) => academicApi.createLessonPlan(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.lessonPlans });
    },
  });
}

export function useUpdateAcademicLessonPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number;
      input: Partial<{
        subject_id: number | null;
        session_id: number | null;
        title: string;
        content: string | null;
        status: "draft" | "published" | "archived";
      }>;
    }) => academicApi.updateLessonPlan(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.lessonPlans });
    },
  });
}

export function useDeleteAcademicLessonPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => academicApi.deleteLessonPlan(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.lessonPlans });
    },
  });
}

/* ======================================================
   TYPE RE-EXPORTS
   ====================================================== */

export type {
  Faculty,
  School,
  AcademicUnit,
  AcademicSession,
  AcademicCalendarEvent,
  Subject,
  Programme,
  Syllabus,
  ElectiveGroup,
  AcademicSection,
  SubjectRegistration,
  FacultyWorkload,
  LessonPlan,
};
