import apiClient from "../lib/api-client";

export const accountService = {
  async changePassword(payload: { current_password: string; password: string; password_confirmation: string }) {
    const response = await apiClient.patch<{ message: string }>("/auth/password", payload);
    return response.data;
  },
  async uploadProfilePhoto(file: File) {
    const form = new FormData();
    form.append("photo", file);
    const response = await apiClient.post<{ message: string; profile_photo: string; profile_photo_url: string }>("/auth/profile-photo", form);
    return response.data;
  },
  async removeProfilePhoto() {
    const response = await apiClient.delete<{ message: string; profile_photo: null; profile_photo_url: null }>("/auth/profile-photo");
    return response.data;
  },
};
