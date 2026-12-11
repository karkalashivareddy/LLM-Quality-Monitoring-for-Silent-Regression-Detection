"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Upload, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";


interface FileUploadProps {
  accept?: string;
  maxSize?: number; // in bytes
  multiple?: boolean;
  onFilesChange: (files: File[]) => void;
  value?: File[];
  disabled?: boolean;
  label?: string;
  helperText?: string;
  error?: string;
}

function fileMatchesAccept(file: File, accept: string) {
  const acceptTypes = accept.split(",").map((type) => type.trim());
  return acceptTypes.some((type) => {
    if (type.endsWith("/*")) return file.type.startsWith(type.slice(0, -1));
    if (type.startsWith(".")) return file.name.toLowerCase().endsWith(type.toLowerCase());
    return file.type === type;
  });
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileUpload({
  accept,
  maxSize = 10 * 1024 * 1024, // 10MB default
  multiple = false,
  onFilesChange,
  value = [],
  disabled = false,
  label,
  helperText,
  error,
}: FileUploadProps) {
  const [dragActive, setDragActive] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const messageId = React.useId();

  const validateAndSetFiles = React.useCallback((files: File[]) => {
    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of multiple ? files : files.slice(0, 1)) {
      if (maxSize && file.size > maxSize) {
        errors.push(`${file.name} exceeds maximum size of ${formatFileSize(maxSize)}`);
        continue;
      }
      if (accept && !fileMatchesAccept(file, accept)) {
        errors.push(`${file.name} is not an accepted file type`);
        continue;
      }
      validFiles.push(file);
    }

    setUploadError(errors.length ? errors.join(", ") : null);
    if (validFiles.length > 0) {
      onFilesChange(multiple ? [...value, ...validFiles] : validFiles);
    }
  }, [accept, maxSize, multiple, onFilesChange, value]);

  const handleDrag = React.useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) {
      setDragActive(false);
    } else if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, [disabled]);

  const handleDrop = React.useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (!disabled && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const files = Array.from(e.dataTransfer.files);
        validateAndSetFiles(files);
      }
    },
    [disabled, validateAndSetFiles]
  );

  const handleFileSelect = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        const files = Array.from(e.target.files);
        validateAndSetFiles(files);
      }
      // Let users select the same file again after removing or correcting it.
      e.currentTarget.value = "";
    },
    [validateAndSetFiles]
  );

  const removeFile = (index: number) => {
    const newFiles = value.filter((_, i) => i !== index);
    onFilesChange(newFiles);
  };

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div
        className={cn(
          "relative flex flex-col items-center justify-center w-full p-6 border-2 border-dashed rounded-lg transition-colors",
          dragActive
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50",
          disabled && "opacity-50 cursor-not-allowed"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (!disabled && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={label || "File upload"}
        aria-describedby={error || uploadError ? `${messageId}-error` : helperText ? `${messageId}-help` : undefined}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="sr-only"
          accept={accept}
          multiple={multiple}
          onChange={handleFileSelect}
          onClick={(event) => event.stopPropagation()}
          disabled={disabled}
          tabIndex={-1}
        />
        <Upload className="h-8 w-8 text-muted-foreground" />
        <p className="mt-2 text-sm text-muted-foreground">
          {dragActive
            ? "Drop files here..."
            : `Click or drag to upload${multiple ? " multiple files" : ""}`}
        </p>
        <p className="text-xs text-muted-foreground">
          Accepted: {accept || "all files"} • Max size: {formatFileSize(maxSize)}
        </p>
      </div>

      {value.length > 0 && (
        <div className="space-y-2">
          {value.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center justify-between p-2 bg-muted/50 rounded-lg"
            >
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{file.name}</span>
                <span className="text-xs text-muted-foreground">
                  {formatFileSize(file.size)}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeFile(index)}
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {helperText && !error && !uploadError && (
        <p id={`${messageId}-help`} className="text-sm text-muted-foreground">{helperText}</p>
      )}
      {(error || uploadError) && <p id={`${messageId}-error`} className="text-sm text-destructive" role="alert">{error || uploadError}</p>}
    </div>
  );
}

export interface FilePreviewProps {
  file: File;
  onParse?: (content: string) => void;
  children?: React.ReactNode;
}

export function FilePreview({ file, onParse, children }: FilePreviewProps) {
  const [preview, setPreview] = React.useState<string>("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const readFile = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const text = await file.text();
        setPreview(text);
        onParse?.(text);
      } catch {
        setError("Failed to read file");
      } finally {
        setIsLoading(false);
      }
    };
    readFile();
  }, [file, onParse]);

  if (isLoading) {
    return <div className="flex items-center justify-center p-4">Loading preview...</div>;
  }

  if (error) {
    return <div className="text-destructive text-sm p-4">{error}</div>;
  }

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{file.name}</div>
      <pre className="max-h-64 overflow-auto p-4 bg-muted/50 rounded-lg text-xs font-mono">
        {preview.slice(0, 5000)}{preview.length > 5000 ? "..." : ""}
      </pre>
      {children}
    </div>
  );
}
