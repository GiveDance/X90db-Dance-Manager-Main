"use client";

import { useEffect, useId, useRef } from "react";
import { Eye, Sparkles, X } from "lucide-react";
import { Uploader } from "./Uploader";
import type { WorkspaceMode } from "./Home";
import { useHomeCopy } from "./visual/useHomeCopy";
import { useLanguage } from "@/i18n/LanguageProvider";

interface UploadDialogProps {
  mode: WorkspaceMode;
  onFile: (file: File) => void;
  onClose: () => void;
}

export function UploadDialog({ mode, onFile, onClose }: UploadDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const copy = useHomeCopy();
  const { t } = useLanguage();
  const onFileRef = useRef(onFile);

  useEffect(() => {
    onFileRef.current = onFile;
  }, [onFile]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="dm-upload-dialog dm-editor-shell"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
      }}
    >
      <div className="dm-upload-dialog-topline">
        <span className="dm-upload-mode-icon" aria-hidden="true">{mode === "learning" ? <Eye /> : <Sparkles />}</span>
        <button type="button" className="dm-icon-button" aria-label={t("关闭")} onClick={onClose} autoFocus><X aria-hidden="true" /></button>
      </div>
      <p className="dm-eyebrow">{mode === "learning" ? "PRACTICE STUDIO" : "PERFORMANCE STUDIO"}</p>
      <h2 id={titleId}>{mode === "learning" ? copy.practiceTitle : copy.performanceTitle}</h2>
      <p id={descriptionId} className="dm-upload-description">{copy.uploadNote}</p>
      <div className="dm-upload-surface">
        <Uploader
          mode={mode}
          onFile={(file) => {
            if (dialogRef.current?.open) onFileRef.current(file);
          }}
        />
      </div>
    </dialog>
  );
}
