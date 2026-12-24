import apiClient from "../lib/api-client";

export interface VisitingFaculty {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  designation?: string | null;
  organisation?: string | null;
  department?: string | null;
  qualification?: string | null;
  expertise?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  is_active: boolean;
  user?: { id: number; email: string; email_verified_at?: string | null } | null;
}

export type VisitingFacultyInput = Omit<VisitingFaculty, "id" | "user">;

export const visitingFacultyService = {
  async list() {
    return (await apiClient.get<{ visiting_faculty: VisitingFaculty[] }>("/visiting-faculty")).data;
  },
  async create(payload: Partial<VisitingFacultyInput>) {
    return (await apiClient.post("/visiting-faculty", payload)).data;
  },
  async update(id: number, payload: Partial<VisitingFacultyInput>) {
    return (await apiClient.patch(`/visiting-faculty/${id}`, payload)).data;
  },
  async deactivate(id: number) {
    return (await apiClient.delete(`/visiting-faculty/${id}`)).data;
  },
  async invite(payload: { name: string; email: string; role_code: "visiting_faculty"; phone?: string; designation?: string; organisation?: string }) {
    return (await apiClient.post("/external-people/invitations", payload)).data;
  },
};
