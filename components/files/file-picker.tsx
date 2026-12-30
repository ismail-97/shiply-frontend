"use client";

import { Camera, FileText, Paperclip, X } from "lucide-react";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CameraButton } from "./camera-button";
import { FILE_TYPES, MAX_FILE_BYTES, formatSize, type FilesDict } from "./types";

/** A file chosen for a record that does not exist yet. */
export interface PickedFile {
  key: string;
  file: File;
  /** Set for images. */
  preview: string | null;
}

/** Chooses files in a form that creates a record; the form uploads them once it exists. */
export function FilePicker({
  dict,
  lang,
  files,
  setFiles,
  disabled,
}: {
  dict: FilesDict;
  lang: string;
  files: PickedFile[];
  setFiles: Dispatch<SetStateAction<PickedFile[]>>;
  disabled?: boolean;
}) {
  const t = dict.files;
  const input = useRef<HTMLInputElement>(null);
  const previews = useRef(new Set<string>());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function add(chosen: File[]) {
    let refused: string | null = null;
    const accepted: PickedFile[] = [];
    for (const file of chosen) {
      if (!FILE_TYPES.includes(file.type)) refused = `${file.name}: ${t.badType}`;
      else if (file.size === 0 || file.size > MAX_FILE_BYTES)
        refused = `${file.name}: ${t.badSize}`;
      else {
        const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
        if (preview) previews.current.add(preview);
        accepted.push({ key: crypto.randomUUID(), file, preview });
      }
    }
    setError(refused);
    setFiles((all) => [...all, ...accepted]);
  }

  function remove({ key, preview }: PickedFile) {
    setFiles((all) => all.filter((f) => f.key !== key));
    if (preview && previews.current.delete(preview)) URL.revokeObjectURL(preview);
  }

  return (
    <div role="group" aria-label={t.title} className="flex flex-col gap-2 text-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-medium">{t.title}</p>
          <p className="text-xs text-muted">{t.hint}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <CameraButton
            words={t}
            onPhoto={(photo) => add([photo])}
            size="icon"
            variant="outline"
            title={t.takePhoto}
            disabled={disabled}
          >
            <Camera aria-hidden className="size-4" />
          </CameraButton>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label={t.add}
            title={t.add}
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            <Paperclip aria-hidden className="size-4" />
          </Button>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept={FILE_TYPES.join(",")}
          onChange={(e) => {
            const chosen = [...(e.target.files ?? [])];
            e.target.value = "";
            add(chosen);
          }}
        />
      </div>
      {error && <Alert>{error}</Alert>}
      {files.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line px-3">
          {files.map((f) => (
            <li key={f.key} className="flex items-center gap-3 py-2">
              {f.preview ? (
                // A local picture: there is nothing for the image optimizer to fetch.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.preview} alt="" className="size-10 shrink-0 rounded object-cover" />
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded bg-surface">
                  <FileText aria-hidden className="size-5 text-muted" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <bdi className="block truncate">{f.file.name}</bdi>
                <span className="block text-xs text-muted">{formatSize(f.file.size, lang)}</span>
              </span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 shrink-0 border-0 text-muted"
                aria-label={`${t.remove}: ${f.file.name}`}
                title={t.remove}
                disabled={disabled}
                onClick={() => remove(f)}
              >
                <X aria-hidden className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
