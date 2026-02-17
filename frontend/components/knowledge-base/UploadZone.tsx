"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, FileSpreadsheet, File, X } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";

interface UploadFile {
  file: File;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

interface UploadZoneProps {
  onUpload: (file: File, onProgress: (pct: number) => void) => Promise<void>;
}

const ACCEPTED = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "text/csv": [".csv"],
  "text/plain": [".txt"],
};

function fileIcon(type: string) {
  if (type.includes("pdf")) return <FileText className="h-4 w-4 text-rose-400" />;
  if (type.includes("csv") || type.includes("sheet"))
    return <FileSpreadsheet className="h-4 w-4 text-emerald-400" />;
  return <File className="h-4 w-4 text-zinc-400" />;
}

export function UploadZone({ onUpload }: UploadZoneProps) {
  const [queue, setQueue] = useState<UploadFile[]>([]);

  const processFile = useCallback(
    async (item: UploadFile) => {
      setQueue((prev) =>
        prev.map((f) =>
          f.file.name === item.file.name ? { ...f, status: "uploading" } : f
        )
      );

      try {
        await onUpload(item.file, (pct) =>
          setQueue((prev) =>
            prev.map((f) =>
              f.file.name === item.file.name ? { ...f, progress: pct } : f
            )
          )
        );
        setQueue((prev) =>
          prev.map((f) =>
            f.file.name === item.file.name
              ? { ...f, status: "done", progress: 100 }
              : f
          )
        );
      } catch {
        setQueue((prev) =>
          prev.map((f) =>
            f.file.name === item.file.name
              ? { ...f, status: "error", error: "Upload failed" }
              : f
          )
        );
      }
    },
    [onUpload]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newItems: UploadFile[] = acceptedFiles.map((f) => ({
        file: f,
        progress: 0,
        status: "pending",
      }));
      setQueue((prev) => [...prev, ...newItems]);
      newItems.forEach(processFile);
    },
    [processFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  const remove = (name: string) =>
    setQueue((prev) => prev.filter((f) => f.file.name !== name));

  return (
    <div className="space-y-4">
      {/* Drop area */}
      <div
        {...getRootProps()}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-all cursor-pointer",
          isDragActive
            ? "border-brand-500 bg-brand-500/5"
            : "border-surface-border hover:border-brand-500/50 hover:bg-surface-elevated/50"
        )}
      >
        <input {...getInputProps()} />
        <div
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-2xl mb-4 transition-all",
            isDragActive ? "bg-brand-500/20" : "bg-surface-elevated"
          )}
        >
          <Upload
            className={cn(
              "h-7 w-7 transition-colors",
              isDragActive ? "text-brand-400" : "text-zinc-500"
            )}
          />
        </div>

        {isDragActive ? (
          <p className="font-medium text-brand-400">Drop files here...</p>
        ) : (
          <>
            <p className="font-medium text-zinc-300">
              Drag & drop files, or{" "}
              <span className="text-brand-400 hover:text-brand-300">browse</span>
            </p>
            <p className="mt-1.5 text-sm text-zinc-600">
              PDF, DOCX, CSV, TXT — up to 50MB each
            </p>
          </>
        )}
      </div>

      {/* Upload queue */}
      {queue.length > 0 && (
        <div className="space-y-2">
          {queue.map((item) => (
            <div
              key={item.file.name}
              className="flex items-center gap-3 rounded-lg border border-surface-border bg-surface-card p-3"
            >
              {fileIcon(item.file.type)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-200 truncate">
                    {item.file.name}
                  </p>
                  <span
                    className={cn(
                      "flex-shrink-0 text-xs",
                      item.status === "done"
                        ? "text-emerald-400"
                        : item.status === "error"
                        ? "text-rose-400"
                        : "text-zinc-500"
                    )}
                  >
                    {item.status === "done"
                      ? "Indexed ✓"
                      : item.status === "error"
                      ? item.error
                      : item.status === "uploading"
                      ? `${item.progress}%`
                      : formatBytes(item.file.size)}
                  </span>
                </div>
                {item.status === "uploading" && (
                  <ProgressBar value={item.progress} className="mt-1.5" />
                )}
              </div>
              {item.status !== "uploading" && (
                <button
                  onClick={() => remove(item.file.name)}
                  className="text-zinc-600 hover:text-zinc-400 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
