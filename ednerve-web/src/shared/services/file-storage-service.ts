
import apiClient from "../lib/api-client";

import type {
  FileCollection,
  FileListResponse,
  FileUploadPayload,
  FileUploadResponse,
  FileResource,
} from "../types/file-storage";

/**
 * Shared file-storage service for the OolaEdNerve web frontend.
 *
 * Wraps the centralized file-storage API (upload, preview, download, replace,
 * remove, list). Tenant isolation and authorization are enforced server-side;
 * this service is a thin HTTP client.
 */
export const fileStorageService = {
  /** Upload a file to a named collection. */
  async upload(
    payload: FileUploadPayload
  ): Promise<FileUploadResponse> {
    const form = new FormData();
    form.append("file", payload.file);
    form.append("collection", payload.collection);
    if (payload.institution_id != null) {
      form.append("institution_id", String(payload.institution_id));
    }
    if (payload.metadata) {
      form.append("metadata", JSON.stringify(payload.metadata));
    }

    const response = await apiClient.post<FileUploadResponse>(
      "/files/upload",
      form,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  /** Return metadata for a file. */
  async getFile(id: number): Promise<FileResource> {
    const response = await apiClient.get<{ file: FileResource }>(
      `/files/${id}`
    );
    return response.data.file;
  },

  /** Download a file (private documents require authorization). */
  async download(id: number): Promise<Blob> {
    const response = await apiClient.get(`/files/${id}/download`, {
      responseType: "blob",
    });
    return response.data as Blob;
  },

  /** Preview a file inline (public assets served directly). */
  async previewUrl(id: number): Promise<string> {
    const response = await apiClient.get<{ file: FileResource }>(
      `/files/${id}/preview`
    );
    return response.data.file.preview_url;
  },

  /** Replace the current version of a file. */
  async replace(
    id: number,
    file: File,
    metadata?: Record<string, unknown>
  ): Promise<FileUploadResponse> {
    const form = new FormData();
    form.append("file", file);
    if (metadata) {
      form.append("metadata", JSON.stringify(metadata));
    }

    const response = await apiClient.put<FileUploadResponse>(
      `/files/${id}`,
      form,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  /** Remove the current version of a file. */
  async remove(id: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/files/${id}`
    );
    return response.data;
  },

  /** List files with optional filters. */
  async list(params?: {
    collection?: FileCollection;
    institution_id?: number;
    per_page?: number;
  }): Promise<FileListResponse> {
    const response = await apiClient.get<FileListResponse>("/files", {
      params,
    });
    return response.data;
  },
};
