
import api from "@/config/api";

/* ======================================================
   ACADEMIC MANAGEMENT SERVICE (institution admin)
   Robust CRUD over academic resources with response
   unwrapping for wrapped Laravel payloads.
   ====================================================== */

export type AcademicResource = {
  id: number;
  code?: string | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  status?: string | null;
  [key: string]: unknown;
};

type WrappedList<T> = { data?: T[]; [key: string]: unknown };

function unwrapList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw;
  const obj = raw as WrappedList<unknown>;
  if (Array.isArray(obj.data)) return obj.data as T[];
  // Fall back to the first array-valued key.
  const firstArray = Object.values(obj).find((v) => Array.isArray(v));
  return (firstArray ?? []) as T[];
}

class AcademicService {
  /* ----------------------------------------------------
     HELPERS
     ---------------------------------------------------- */

  async _post(path: string, input: Record<string, unknown>) {
    const { data } = await api.post(path, input);
    return data;
  }

  async _patch(path: string, input: Record<string, unknown>) {
    const { data } = await api.patch(path, input);
    return data;
  }

  async _delete(path: string) {
    const { data } = await api.delete(path);
    return data;
  }

  /* ----------------------------------------------------
     ACADEMIC UNITS
     /academic-units
     ---------------------------------------------------- */
  async listAcademicUnits(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/academic-units",
    );
    return unwrapList(data);
  }

  async createAcademicUnit(input: Record<string, unknown>) {
    return this._post("/academic-units", input);
  }

  async updateAcademicUnit(id: number, input: Record<string, unknown>) {
    return this._patch(`/academic-units/${id}`, input);
  }

  async deleteAcademicUnit(id: number) {
    return this._delete(`/academic-units/${id}`);
  }

  /* ----------------------------------------------------
     ACADEMIC SESSIONS
     /academic-sessions
     ---------------------------------------------------- */
  async listAcademicSessions(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/academic-sessions",
    );
    return unwrapList(data);
  }

  async createAcademicSession(input: Record<string, unknown>) {
    return this._post("/academic-sessions", input);
  }

  async updateAcademicSession(id: number, input: Record<string, unknown>) {
    return this._patch(`/academic-sessions/${id}`, input);
  }

  async deleteAcademicSession(id: number) {
    return this._delete(`/academic-sessions/${id}`);
  }

  async activateAcademicSession(id: number) {
    return this._patch(`/academic-sessions/${id}/activate`, {});
  }

  /* ----------------------------------------------------
     ACADEMIC CALENDAR
     /academic-calendar
     ---------------------------------------------------- */
  async listAcademicCalendar(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/academic-calendar",
    );
    return unwrapList(data);
  }

  async createAcademicCalendar(input: Record<string, unknown>) {
    return this._post("/academic-calendar", input);
  }

  async updateAcademicCalendar(id: number, input: Record<string, unknown>) {
    return this._patch(`/academic-calendar/${id}`, input);
  }

  async deleteAcademicCalendar(id: number) {
    return this._delete(`/academic-calendar/${id}`);
  }

  /* ----------------------------------------------------
     SUBJECTS
     /subjects
     ---------------------------------------------------- */
  async listSubjects(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>("/subjects");
    return unwrapList(data);
  }

  async createSubject(input: Record<string, unknown>) {
    return this._post("/subjects", input);
  }

  async updateSubject(id: number, input: Record<string, unknown>) {
    return this._patch(`/subjects/${id}`, input);
  }

  async deleteSubject(id: number) {
    return this._delete(`/subjects/${id}`);
  }

  /* ----------------------------------------------------
     PROGRAMMES
     /programmes
     ---------------------------------------------------- */
  async listProgrammes(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>("/programmes");
    return unwrapList(data);
  }

  async createProgramme(input: Record<string, unknown>) {
    return this._post("/programmes", input);
  }

  async updateProgramme(id: number, input: Record<string, unknown>) {
    return this._patch(`/programmes/${id}`, input);
  }

  async deleteProgramme(id: number) {
    return this._delete(`/programmes/${id}`);
  }

  /* ----------------------------------------------------
     SYLLABI
     /syllabi
     ---------------------------------------------------- */
  async listSyllabi(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>("/syllabi");
    return unwrapList(data);
  }

  async createSyllabus(input: Record<string, unknown>) {
    return this._post("/syllabi", input);
  }

  async deleteSyllabus(id: number) {
    return this._delete(`/syllabi/${id}`);
  }

  /* ----------------------------------------------------
     ELECTIVE GROUPS
     /elective-groups
     ---------------------------------------------------- */
  async listElectiveGroups(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/elective-groups",
    );
    return unwrapList(data);
  }

  async createElectiveGroup(input: Record<string, unknown>) {
    return this._post("/elective-groups", input);
  }

  async updateElectiveGroup(id: number, input: Record<string, unknown>) {
    return this._patch(`/elective-groups/${id}`, input);
  }

  async deleteElectiveGroup(id: number) {
    return this._delete(`/elective-groups/${id}`);
  }

  /* ----------------------------------------------------
     ACADEMIC SECTIONS
     /academic-sections
     ---------------------------------------------------- */
  async listAcademicSections(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/academic-sections",
    );
    return unwrapList(data);
  }

  async createAcademicSection(input: Record<string, unknown>) {
    return this._post("/academic-sections", input);
  }

  async updateAcademicSection(id: number, input: Record<string, unknown>) {
    return this._patch(`/academic-sections/${id}`, input);
  }

  async deleteAcademicSection(id: number) {
    return this._delete(`/academic-sections/${id}`);
  }

  /* ----------------------------------------------------
     SUBJECT REGISTRATIONS
     /subject-registrations
     ---------------------------------------------------- */
  async listSubjectRegistrations(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/subject-registrations",
    );
    return unwrapList(data);
  }

  async createSubjectRegistration(input: Record<string, unknown>) {
    return this._post("/subject-registrations", input);
  }

  async updateSubjectRegistration(id: number, input: Record<string, unknown>) {
    return this._patch(`/subject-registrations/${id}`, input);
  }

  async deleteSubjectRegistration(id: number) {
    return this._delete(`/subject-registrations/${id}`);
  }

  /* ----------------------------------------------------
     FACULTY WORKLOAD
     /faculty-workload
     ---------------------------------------------------- */
  async listFacultyWorkload(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/faculty-workload",
    );
    return unwrapList(data);
  }

  async createFacultyWorkload(input: Record<string, unknown>) {
    return this._post("/faculty-workload", input);
  }

  async updateFacultyWorkload(id: number, input: Record<string, unknown>) {
    return this._patch(`/faculty-workload/${id}`, input);
  }

  async deleteFacultyWorkload(id: number) {
    return this._delete(`/faculty-workload/${id}`);
  }

  /* ----------------------------------------------------
     LESSON PLANS
     /lesson-plans
     ---------------------------------------------------- */
  async listLessonPlans(): Promise<AcademicResource[]> {
    const { data } = await api.get<WrappedList<AcademicResource>>(
      "/lesson-plans",
    );
    return unwrapList(data);
  }

  async createLessonPlan(input: Record<string, unknown>) {
    return this._post("/lesson-plans", input);
  }

  async updateLessonPlan(id: number, input: Record<string, unknown>) {
    return this._patch(`/lesson-plans/${id}`, input);
  }

  async deleteLessonPlan(id: number) {
    return this._delete(`/lesson-plans/${id}`);
  }
}

export const academicApi = new AcademicService();
