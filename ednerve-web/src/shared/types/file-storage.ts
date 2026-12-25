
/** File collections supported by the shared storage foundation. */
export type FileCollection =
  | "institution_logo"
  | "profile_photo"
  | "student_document"
  | "applicant_document";

/** Disk visibility for a stored file. */
export type FileDisk = "public" | "private";

/** A single file version record returned by the API. */
export interface FileResource {
  id: number;
  collection: FileCollection;
  name: string;
  path: string;
  disk: FileDisk;
  mime_type: string | null;
  size_bytes: number | null;
  checksum_sha256: string | null;
  version: number;
  is_current: boolean;
  is_public: boolean;
  preview_url: string;
  download_url: string;
  metadata: Record<string, unknown> | null;
  created_by: number | null;
  created_at: string | null;
  institution_id: number | null;
  user_id: number;
}

/** Paginated list of files. */
export interface FileListResponse {
  files: FileResource[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
}

/** Request payload for uploading a file. */
export interface FileUploadPayload {
  file: File;
  collection: FileCollection;
  institution_id?: number | null;
  metadata?: Record<string, unknown>;
}

/** Response from uploading or replacing a file. */
export interface FileUploadResponse {
  message: string;
  file: FileResource;
}

/** Validation rules per collection (mirrors backend FileStorageService). */
export interface FileCollectionRule {
  disk: FileDisk;
  mimes: string[];
  max_kb: number;
}

export const FILE_COLLECTION_RULES: Record<FileCollection, FileCollectionRule> = {
  institution_logo: {
    disk: "public",
    mimes: ["jpg", "jpeg", "png", "webp"],
    max_kb: 2048,
  },
  profile_photo: {
    disk: "public",
    mimes: ["jpg", "jpeg", "png", "webp"],
    max_kb: 2048,
  },
  student_document: {
    disk: "private",
    mimes: ["pdf", "jpg", "jpeg", "png"],
    max_kb: 10240,
  },
  applicant_document: {
    disk: "private",
    mimes: ["pdf", "jpg", "jpeg", "png", "webp"],
    max_kb: 10240,
  },
};

export const MAX_FILE_SIZE_BYTES = {
  institution_logo: 2048 * 1024,
  profile_photo: 2048 * 1024,
  student_document: 10240 * 1024,
  applicant_document: 10240 * 1024,
} as const;

export const ALLOWED_MIME_TYPES: Record<FileCollection, string[]> = {
  institution_logo: ["image/jpeg", "image/png", "image/webp"],
  profile_photo: ["image/jpeg", "image/png", "image/webp"],
  student_document: ["application/pdf", "image/jpeg", "image/png"],
  applicant_document: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
} as const;
