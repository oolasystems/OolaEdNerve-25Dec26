
import apiClient from "../lib/api-client";
import { fileStorageService } from "./file-storage-service";

export const accountService = {
  async changePassword(payload: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }) {
    const response = await apiClient.patch<{ message: string }>(
      "/auth/password",
      payload
    );
    return response.data;
  },
  async uploadProfilePhoto(file: File) {
    const response = await fileStorageService.upload({
      file,
      collection: "profile_photo",
    });
    return {
      message: response.message,
      profile_photo: response.file.path,
      profile_photo_url: response.file.preview_url,
      file_id: response.file.id,
    };
  },
  async removeProfilePhoto() {
    const response = await apiClient.delete<{
      message: string;
      profile_photo: null;
      profile_photo_url: null;
    }>("/auth/profile-photo");
    return response.data;
  },
};
