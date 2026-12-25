
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FC,
} from "react";
import { Upload, CheckCircle2 } from "lucide-react";

import { fileStorageService } from "../services/file-storage-service";
import { Button } from "./Button";
import { Card } from "./Card";
import { Alert } from "./Alert";
import { EmptyState } from "./EmptyState";

import type { FileCollection, FileUploadResponse } from "../types/file-storage";

export interface FileUploadProps {
  collection: FileCollection;
  acceptedMimes?: string[];
  maxSizeKb?: number;
  onUpload: (result: FileUploadResponse) => void;
  onError?: (message: string) => void;
  disabled?: boolean;
  className?: string;
  showPreview?: boolean;
  initialFile?: { name: string; url: string } | null;
}

export const FileUpload: FC<FileUploadProps> = ({
  collection,
  acceptedMimes,
  maxSizeKb,
  onUpload,
  onError,
  disabled = false,
  className = "",
  showPreview = true,
  initialFile = null,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialFile?.url ?? null
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const maxSize = maxSizeKb ?? 2048;
  const allowedMimes = useMemo(
    () =>
      acceptedMimes ?? [
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
      ],
    [acceptedMimes]
  );

  const clearError = useCallback(() => setError(null), []);

  const processFile = useCallback(
    (selectedFile: File) => {
      clearError();

      if (!allowedMimes.includes(selectedFile.type)) {
        const msg = `Unsupported file type. Allowed: ${allowedMimes
          .map((m) => m.split("/")[1])
          .join(", ")}.`;
        setError(msg);
        onError?.(msg);
        return;
      }

      const maxBytes = maxSize * 1024;
      if (selectedFile.size > maxBytes) {
        const msg = `File size exceeds ${maxSize / 1024} MB limit.`;
        setError(msg);
        onError?.(msg);
        return;
      }

      setFile(selectedFile);

      if (showPreview && selectedFile.type.startsWith("image/")) {
        const url = URL.createObjectURL(selectedFile);
        setPreviewUrl(url);
      }
    },
    [allowedMimes, maxSize, showPreview, clearError, onError]
  );

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      if (disabled) return;
      const files = event.dataTransfer.files;
      if (files.length > 0) {
        processFile(files[0]);
      }
    },
    [disabled, processFile]
  );

  const handleDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
    },
    []
  );

  const handleFileSelect = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      const selected = event.target.files;
      if (selected && selected.length > 0) {
        processFile(selected[0]);
      }
    },
    [disabled, processFile]
  );

  const handleUpload = useCallback(async () => {
    if (!file) return;
    setUploading(true);
    clearError();

    try {
      const result = await fileStorageService.upload({
        file,
        collection,
      });
      onUpload(result);
      setFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Upload failed. Please try again.";
      setError(message);
      onError?.(message);
    } finally {
      setUploading(false);
    }
  }, [file, collection, clearError, onUpload, onError]);

  const handleRemove = useCallback(() => {
    setFile(null);
    setPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const hasFile = file != null || initialFile != null;

  return (
    <Card
      className={[
        "file-upload-card",
        disabled ? "file-upload-card--disabled" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {error && (
        <Alert tone="error" className="file-upload-error">
          {error}
        </Alert>
      )}

      <div
        className="file-upload-dropzone"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        role="button"
        tabIndex={0}
        aria-label="Drop or select a file to upload"
      >
        {!hasFile ? (
          <div className="file-upload-empty">
            <Upload size={32} aria-hidden="true" />
            <p className="file-upload-hint">
              Drag and drop a file here, or click to browse
            </p>
            <Button
              type="button"
              variant="primary"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              Choose file
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              className="sr-only"
              accept={allowedMimes.join(",")}
              onChange={handleFileSelect}
              disabled={disabled}
            />
          </div>
        ) : (
          <div className="file-upload-selected">
            {showPreview && previewUrl ? (
              <img
                src={previewUrl}
                alt={file?.name ?? "Selected file"}
                className="file-upload-preview"
              />
            ) : (
              <div className="file-upload-icon">
                <Upload size={24} aria-hidden="true" />
              </div>
            )}
            <div className="file-upload-info">
              <strong className="file-upload-name">
                {file?.name ?? initialFile?.name}
              </strong>
              <span className="file-upload-size">
                {((file?.size ?? 0) / 1024).toFixed(1)} KB
              </span>
            </div>
            <div className="file-upload-actions">
              <Button
                type="button"
                variant="primary"
                disabled={disabled || uploading}
                onClick={handleUpload}
                loading={uploading}
              >
                {uploading ? "Uploading…" : "Upload"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                tone="danger"
                disabled={disabled}
                onClick={handleRemove}
              >
                Remove
              </Button>
            </div>
          </div>
        )}
      </div>

      {hasFile && !file && initialFile && showPreview && initialFile.url ? (
        <EmptyState
          icon={<CheckCircle2 size={24} />}
          title="Current file"
          description={initialFile.name}
        />
      ) : null}
    </Card>
  );
};

export default FileUpload;
