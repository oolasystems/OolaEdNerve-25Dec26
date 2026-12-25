
import api from "@/config/api";

/* ======================================================
   ACADEMIC MANAGEMENT SERVICE (institution admin)
   Typed CRUD over academic resources with response
   unwrapping for wrapped Laravel payloads.
   ====================================================== */

/* ----------------------------------------------------
   TYPES
   ---------------------------------------------------- */

export type RoleType = "institution_admin" | "department_head" | "faculty" | "accountant" | "student" | "parent" | "superadmin";

export type AcademicUnitStatus = "active" | "inactive";
export type AcademicUnitType = "department" | "school" | "centre" | "office" | "division";

export interface Faculty {
  id: number;
  code: string;
  name: string;
  status: AcademicUnitStatus;
}

export interface School {
  id: number;
  code: string;
  name: string;
  faculty_id: number | null;
  status: AcademicUnitStatus;
  faculty?: Faculty | null;
}

export interface AcademicUnit {
  id: number;
  code: string;
  name: string;
  unit_type: AcademicUnitType;
  faculty_id: number | null;
  school_id: number | null;
  status: AcademicUnitStatus;
  faculty?: Faculty | null;
  school?: School | null;
}

export interface AcademicSession {
  id: number;
  name: string;
  code: string;
  start_date: string | null;
  end_date: string | null;
  status: "active" | "inactive" | "upcoming" | "completed";
  is_current: boolean;
}

export interface AcademicCalendarEvent {
  id: number;
  title: string;
  date: string;
  type: string;
  description: string | null;
  status: "active" | "inactive";
}

export interface Subject {
  id: number;
  code: string;
  name: string;
  credits: number | null;
  status: "active" | "inactive";
}

export interface Programme {
  id: number;
  code: string;
  name: string;
  duration_years: number | null;
  status: "active" | "inactive";
}

export interface Syllabus {
  id: number;
  programme_id: number | null;
  session_id: number | null;
  title: string;
  status: "draft" | "submitted" | "approved" | "published" | "archived";
}

export interface ElectiveGroup {
  id: number;
  code: string;
  name: string;
  programme_id: number | null;
  status: "active" | "inactive";
}

export interface AcademicSection {
  id: number;
  name: string;
  code: string | null;
  session_id: number | null;
  programme_id: number | null;
  status: "active" | "inactive";
}

export interface SubjectRegistration {
  id: number;
  student_id: number | null;
  subject_id: number | null;
  session_id: number | null;
  status: "active" | "inactive" | "dropped" | "completed";
}

export interface FacultyWorkload {
  id: number;
  faculty_id: number | null;
  subject_id: number | null;
  session_id: number | null;
  status: "active" | "inactive";
}

export interface LessonPlan {
  id: number;
  subject_id: number | null;
  session_id: number | null;
  title: string;
  content: string | null;
  status: "draft" | "published" | "archived";
}

/* ----------------------------------------------------
   RESPONSE WRAPPER TYPES
   ---------------------------------------------------- */

type FacultyListResponse = { faculties: Faculty[] };
type SchoolListResponse = { schools: School[] };
type AcademicUnitListResponse = { academic_units: AcademicUnit[] };
type AcademicSessionListResponse = { academic_sessions: AcademicSession[] };
type AcademicCalendarListResponse = { academic_calendar: AcademicCalendarEvent[] };
type SubjectListResponse = { subjects: Subject[] };
type ProgrammeListResponse = { programmes: Programme[] };
type SyllabusListResponse = { syllabi: Syllabus[] };
type ElectiveGroupListResponse = { elective_groups: ElectiveGroup[] };
type AcademicSectionListResponse = { academic_sections: AcademicSection[] };
type SubjectRegistrationListResponse = { subject_registrations: SubjectRegistration[] };
type FacultyWorkloadListResponse = { faculty_workload: FacultyWorkload[] };
type LessonPlanListResponse = { lesson_plans: LessonPlan[] };

/* ----------------------------------------------------
   UNWRAPPING HELPERS
   ---------------------------------------------------- */

function unwrapList<T>(raw: unknown, arrayKey: string): T[] {
  if (Array.isArray(raw)) return raw as T[];
  const obj = raw as Record<string, unknown>;
  if (Array.isArray(obj[arrayKey])) return obj[arrayKey] as T[];
  const firstArray = Object.values(obj).find((v) => Array.isArray(v));
  return (firstArray ?? []) as T[];
}

/* ----------------------------------------------------
   REQUEST HELPERS
   ---------------------------------------------------- */

async function _post<T>(path: string, input: Record<string, unknown>): Promise<T> {
  const { data } = await api.post<T>(path, input);
  return data;
}

async function _put<T>(path: string, input: Record<string, unknown>): Promise<T> {
  const { data } = await api.put<T>(path, input);
  return data;
}

async function _del<T>(path: string): Promise<T> {
  const { data } = await api.delete<T>(path);
  return data;
}

/* ======================================================
   ACADEMIC SERVICE
   ====================================================== */

class AcademicService {
  /* ----------------------------------------------------
     FACULTIES
     /faculties
     ---------------------------------------------------- */
  async listFaculties(): Promise<Faculty[]> {
    const { data } = await api.get<FacultyListResponse>("/faculties");
    return unwrapList(data, "faculties");
  }

  async createFaculty(input: { code: string; name: string; status: AcademicUnitStatus }): Promise<Faculty> {
    return _post("/faculties", input);
  }

  async updateFaculty(id: number, input: { code?: string; name?: string; status?: AcademicUnitStatus }): Promise<Faculty> {
    return _put(`/faculties/${id}`, input);
  }

  async deleteFaculty(id: number): Promise<{ message: string }> {
    return _del(`/faculties/${id}`);
  }

  /* ----------------------------------------------------
     SCHOOLS
     /schools
     ---------------------------------------------------- */
  async listSchools(): Promise<School[]> {
    const { data } = await api.get<SchoolListResponse>("/schools");
    return unwrapList(data, "schools");
  }

  async createSchool(input: { code: string; name: string; faculty_id: number | null; status: AcademicUnitStatus }): Promise<School> {
    return _post("/schools", input);
  }

  async updateSchool(id: number, input: { code?: string; name?: string; faculty_id?: number | null; status?: AcademicUnitStatus }): Promise<School> {
    return _put(`/schools/${id}`, input);
  }

  async deleteSchool(id: number): Promise<{ message: string }> {
    return _del(`/schools/${id}`);
  }

  /* ----------------------------------------------------
     ACADEMIC UNITS
     /academic-units
     ---------------------------------------------------- */
  async listAcademicUnits(): Promise<AcademicUnit[]> {
    const { data } = await api.get<AcademicUnitListResponse>("/academic-units");
    return unwrapList(data, "academic_units");
  }

  async createAcademicUnit(input: {
    code: string;
    name: string;
    unit_type: AcademicUnitType;
    faculty_id: number | null;
    school_id: number | null;
    status: AcademicUnitStatus;
  }): Promise<AcademicUnit> {
    return _post("/academic-units", input);
  }

  async updateAcademicUnit(id: number, input: Partial<{
    code: string;
    name: string;
    unit_type: AcademicUnitType;
    faculty_id: number | null;
    school_id: number | null;
    status: AcademicUnitStatus;
  }>): Promise<AcademicUnit> {
    return _put(`/academic-units/${id}`, input);
  }

  async deleteAcademicUnit(id: number): Promise<{ message: string }> {
    return _del(`/academic-units/${id}`);
  }

  /* ----------------------------------------------------
     ACADEMIC SESSIONS
     /academic-sessions
     ---------------------------------------------------- */
  async listAcademicSessions(): Promise<AcademicSession[]> {
    const { data } = await api.get<AcademicSessionListResponse>("/academic-sessions");
    return unwrapList(data, "academic_sessions");
  }

  async createAcademicSession(input: {
    name: string;
    code: string;
    start_date: string;
    end_date: string;
    status: "active" | "inactive" | "upcoming" | "completed";
    is_current?: boolean;
  }): Promise<AcademicSession> {
    return _post("/academic-sessions", input);
  }

  async updateAcademicSession(id: number, input: Partial<{
    name: string;
    code: string;
    start_date: string;
    end_date: string;
    status: "active" | "inactive" | "upcoming" | "completed";
    is_current: boolean;
  }>): Promise<AcademicSession> {
    return _put(`/academic-sessions/${id}`, input);
  }

  async deleteAcademicSession(id: number): Promise<{ message: string }> {
    return _del(`/academic-sessions/${id}`);
  }

  async activateAcademicSession(id: number): Promise<AcademicSession> {
    return _post(`/academic-sessions/${id}/activate`, {});
  }

  /* ----------------------------------------------------
     ACADEMIC CALENDAR
     /academic-calendar
     ---------------------------------------------------- */
  async listAcademicCalendar(): Promise<AcademicCalendarEvent[]> {
    const { data } = await api.get<AcademicCalendarListResponse>("/academic-calendar");
    return unwrapList(data, "academic_calendar");
  }

  async createAcademicCalendar(input: {
    title: string;
    date: string;
    type: string;
    description?: string | null;
    status: "active" | "inactive";
  }): Promise<AcademicCalendarEvent> {
    return _post("/academic-calendar", input);
  }

  async updateAcademicCalendar(id: number, input: Partial<{
    title: string;
    date: string;
    type: string;
    description: string | null;
    status: "active" | "inactive";
  }>): Promise<AcademicCalendarEvent> {
    return _put(`/academic-calendar/${id}`, input);
  }

  async deleteAcademicCalendar(id: number): Promise<{ message: string }> {
    return _del(`/academic-calendar/${id}`);
  }

  /* ----------------------------------------------------
     SUBJECTS
     /subjects
     ---------------------------------------------------- */
  async listSubjects(): Promise<Subject[]> {
    const { data } = await api.get<SubjectListResponse>("/subjects");
    return unwrapList(data, "subjects");
  }

  async createSubject(input: {
    code: string;
    name: string;
    credits?: number | null;
    status: "active" | "inactive";
  }): Promise<Subject> {
    return _post("/subjects", input);
  }

  async updateSubject(id: number, input: Partial<{
    code: string;
    name: string;
    credits: number | null;
    status: "active" | "inactive";
  }>): Promise<Subject> {
    return _put(`/subjects/${id}`, input);
  }

  async deleteSubject(id: number): Promise<{ message: string }> {
    return _del(`/subjects/${id}`);
  }

  /* ----------------------------------------------------
     PROGRAMMES
     /programmes
     ---------------------------------------------------- */
  async listProgrammes(): Promise<Programme[]> {
    const { data } = await api.get<ProgrammeListResponse>("/programmes");
    return unwrapList(data, "programmes");
  }

  async createProgramme(input: {
    code: string;
    name: string;
    duration_years?: number | null;
    status: "active" | "inactive";
  }): Promise<Programme> {
    return _post("/programmes", input);
  }

  async updateProgramme(id: number, input: Partial<{
    code: string;
    name: string;
    duration_years: number | null;
    status: "active" | "inactive";
  }>): Promise<Programme> {
    return _put(`/programmes/${id}`, input);
  }

  async deleteProgramme(id: number): Promise<{ message: string }> {
    return _del(`/programmes/${id}`);
  }

  /* ----------------------------------------------------
     SYLLABI
     /syllabi
     ---------------------------------------------------- */
  async listSyllabi(): Promise<Syllabus[]> {
    const { data } = await api.get<SyllabusListResponse>("/syllabi");
    return unwrapList(data, "syllabi");
  }

  async createSyllabus(input: {
    programme_id: number | null;
    session_id: number | null;
    title: string;
    status: "draft" | "submitted" | "approved" | "published" | "archived";
  }): Promise<Syllabus> {
    return _post("/syllabi", input);
  }

  async updateSyllabus(id: number, input: Partial<{
    programme_id: number | null;
    session_id: number | null;
    title: string;
    status: "draft" | "submitted" | "approved" | "published" | "archived";
  }>): Promise<Syllabus> {
    return _put(`/syllabi/${id}`, input);
  }

  async deleteSyllabus(id: number): Promise<{ message: string }> {
    return _del(`/syllabi/${id}`);
  }

  /* ----------------------------------------------------
     ELECTIVE GROUPS
     /elective-groups
     ---------------------------------------------------- */
  async listElectiveGroups(): Promise<ElectiveGroup[]> {
    const { data } = await api.get<ElectiveGroupListResponse>("/elective-groups");
    return unwrapList(data, "elective_groups");
  }

  async createElectiveGroup(input: {
    code: string;
    name: string;
    programme_id: number | null;
    status: "active" | "inactive";
  }): Promise<ElectiveGroup> {
    return _post("/elective-groups", input);
  }

  async updateElectiveGroup(id: number, input: Partial<{
    code: string;
    name: string;
    programme_id: number | null;
    status: "active" | "inactive";
  }>): Promise<ElectiveGroup> {
    return _put(`/elective-groups/${id}`, input);
  }

  async deleteElectiveGroup(id: number): Promise<{ message: string }> {
    return _del(`/elective-groups/${id}`);
  }

  /* ----------------------------------------------------
     ACADEMIC SECTIONS
     /academic-sections
     ---------------------------------------------------- */
  async listAcademicSections(): Promise<AcademicSection[]> {
    const { data } = await api.get<AcademicSectionListResponse>("/academic-sections");
    return unwrapList(data, "academic_sections");
  }

  async createAcademicSection(input: {
    name: string;
    code?: string | null;
    session_id: number | null;
    programme_id: number | null;
    status: "active" | "inactive";
  }): Promise<AcademicSection> {
    return _post("/academic-sections", input);
  }

  async updateAcademicSection(id: number, input: Partial<{
    name: string;
    code: string | null;
    session_id: number | null;
    programme_id: number | null;
    status: "active" | "inactive";
  }>): Promise<AcademicSection> {
    return _put(`/academic-sections/${id}`, input);
  }

  async deleteAcademicSection(id: number): Promise<{ message: string }> {
    return _del(`/academic-sections/${id}`);
  }

  /* ----------------------------------------------------
     SUBJECT REGISTRATIONS
     /subject-registrations
     ---------------------------------------------------- */
  async listSubjectRegistrations(): Promise<SubjectRegistration[]> {
    const { data } = await api.get<SubjectRegistrationListResponse>("/subject-registrations");
    return unwrapList(data, "subject_registrations");
  }

  async createSubjectRegistration(input: {
    student_id: number | null;
    subject_id: number | null;
    session_id: number | null;
    status: "active" | "inactive" | "dropped" | "completed";
  }): Promise<SubjectRegistration> {
    return _post("/subject-registrations", input);
  }

  async updateSubjectRegistration(id: number, input: Partial<{
    student_id: number | null;
    subject_id: number | null;
    session_id: number | null;
    status: "active" | "inactive" | "dropped" | "completed";
  }>): Promise<SubjectRegistration> {
    return _put(`/subject-registrations/${id}`, input);
  }

  async deleteSubjectRegistration(id: number): Promise<{ message: string }> {
    return _del(`/subject-registrations/${id}`);
  }

  /* ----------------------------------------------------
     FACULTY WORKLOAD
     /faculty-workload
     ---------------------------------------------------- */
  async listFacultyWorkload(): Promise<FacultyWorkload[]> {
    const { data } = await api.get<FacultyWorkloadListResponse>("/faculty-workload");
    return unwrapList(data, "faculty_workload");
  }

  async createFacultyWorkload(input: {
    faculty_id: number | null;
    subject_id: number | null;
    session_id: number | null;
    status: "active" | "inactive";
  }): Promise<FacultyWorkload> {
    return _post("/faculty-workload", input);
  }

  async updateFacultyWorkload(id: number, input: Partial<{
    faculty_id: number | null;
    subject_id: number | null;
    session_id: number | null;
    status: "active" | "inactive";
  }>): Promise<FacultyWorkload> {
    return _put(`/faculty-workload/${id}`, input);
  }

  async deleteFacultyWorkload(id: number): Promise<{ message: string }> {
    return _del(`/faculty-workload/${id}`);
  }

  /* ----------------------------------------------------
     LESSON PLANS
     /lesson-plans
     ---------------------------------------------------- */
  async listLessonPlans(): Promise<LessonPlan[]> {
    const { data } = await api.get<LessonPlanListResponse>("/lesson-plans");
    return unwrapList(data, "lesson_plans");
  }

  async createLessonPlan(input: {
    subject_id: number | null;
    session_id: number | null;
    title: string;
    content?: string | null;
    status: "draft" | "published" | "archived";
  }): Promise<LessonPlan> {
    return _post("/lesson-plans", input);
  }

  async updateLessonPlan(id: number, input: Partial<{
    subject_id: number | null;
    session_id: number | null;
    title: string;
    content: string | null;
    status: "draft" | "published" | "archived";
  }>): Promise<LessonPlan> {
    return _put(`/lesson-plans/${id}`, input);
  }

  async deleteLessonPlan(id: number): Promise<{ message: string }> {
    return _del(`/lesson-plans/${id}`);
  }
}

export const academicApi = new AcademicService();
