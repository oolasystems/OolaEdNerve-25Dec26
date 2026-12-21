import apiClient from "../lib/api-client";
import type {
  AttendanceProgramme,
  AttendanceStatus,
  AttendanceSummaryResponse,
  OpenSheetResponse,
  TimetableEntry,
  TimetableQuery,
} from "../types/attendance";

export const attendanceService = {
  async getProgrammeOptions(): Promise<{ programmes: AttendanceProgramme[] }> {
    try {
      const response = await apiClient.get<{
        programmes: AttendanceProgramme[];
      }>("/timetable/programmes");
      return response.data;
    } catch (error) {
      // Backward compatibility while the dedicated scoped endpoint rolls out.
      if (
        (error as { response?: { status?: number } }).response?.status !== 404
      )
        throw error;
      const response = await apiClient.get<{
        programmes: AttendanceProgramme[];
      }>("/programmes");
      return { programmes: response.data.programmes ?? [] };
    }
  },

  async getTimetable(
    params?: TimetableQuery,
  ): Promise<{ timetable: TimetableEntry[] }> {
    const response = await apiClient.get<{ timetable: TimetableEntry[] }>(
      "/timetable",
      { params },
    );
    return response.data;
  },

  async getMyTimetable(): Promise<{ timetable: TimetableEntry[] }> {
    const response = await apiClient.get<{ timetable: TimetableEntry[] }>(
      "/timetable/mine",
    );
    return response.data;
  },

  async createEntry(payload: {
    programme_id: number;
    semester: number;
    section?: string;
    day_of_week: number;
    period_no: number;
    subject_id: number;
    faculty_user_id?: number | null;
    room?: string;
  }) {
    const response = await apiClient.post("/timetable/entries", payload);
    return response.data;
  },

  async updateEntry(
    id: number,
    payload: Partial<{
      programme_id: number;
      semester: number;
      section: string;
      day_of_week: number;
      period_no: number;
      subject_id: number;
      faculty_user_id: number | null;
      room: string | null;
      status: "active" | "archived";
    }>,
  ) {
    const response = await apiClient.patch(`/timetable/entries/${id}`, payload);
    return response.data;
  },

  async deleteEntry(id: number) {
    const response = await apiClient.delete(`/timetable/entries/${id}`);
    return response.data;
  },

  async openSheet(
    timetableEntryId: number,
    date: string,
  ): Promise<OpenSheetResponse> {
    const response = await apiClient.post<OpenSheetResponse>(
      "/attendance/sheets/open",
      {
        timetable_entry_id: timetableEntryId,
        date,
      },
    );
    return response.data;
  },

  async getSheet(sheetId: number): Promise<OpenSheetResponse> {
    const response = await apiClient.get<OpenSheetResponse>(
      `/attendance/sheets/${sheetId}`,
    );
    return response.data;
  },

  async saveSheet(
    sheetId: number,
    records: Array<{ student_profile_id: number; status: AttendanceStatus }>,
  ): Promise<{ message: string; saved: number }> {
    const response = await apiClient.put(
      `/attendance/sheets/${sheetId}/records`,
      { records },
    );
    return response.data;
  },

  async getSummary(params: {
    programme_id: number;
    semester?: number;
    section?: string;
  }): Promise<AttendanceSummaryResponse> {
    const response = await apiClient.get<AttendanceSummaryResponse>(
      "/attendance/summary",
      {
        params,
      },
    );
    return response.data;
  },
};
