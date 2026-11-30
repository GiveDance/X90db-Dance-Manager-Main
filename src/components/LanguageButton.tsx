"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { useLanguage, type AppLanguage } from "@/i18n/LanguageProvider";
import { useWorkspacePopoverAlignment } from "@/hooks/useWorkspacePopoverAlignment";

const BUTTON_CLASS =
  "flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-white/10 hover:text-white workspace:bg-dm-control workspace:text-dm-body workspace:text-dm-primary workspace:hover:bg-dm-hover";

const LANGUAGE_OPTIONS: Array<{ value: AppLanguage; label: "简体中文" | "英语" }> = [
  { value: "zh-CN", label: "简体中文" },
  { value: "en", label: "英语" },
];

export function LanguageButton() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  useWorkspacePopoverAlignment(open, menuRef, popupRef);
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        title={t("语言")}
        aria-haspopup="menu"
        aria-expanded={open}
        className={BUTTON_CLASS}
      >
        <Languages className="h-3.5 w-3.5" />
        {t("语言")}
        <ChevronDown className="h-3 w-3" />
      </button>

      {open && (
        <div
          ref={popupRef}
          role="menu"
          className="absolute right-0 top-full z-[100] mt-2 w-56 rounded-xl border border-white/10 bg-neutral-950/95 p-2 text-xs text-neutral-200 shadow-2xl backdrop-blur-xl workspace:border-dm-border workspace:bg-dm-panel workspace:text-dm-body workspace:text-dm-primary"
        >
          <div className="flex flex-col gap-1">
            {LANGUAGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={language === option.value}
                onClick={() => setLanguage(option.value)}
                className="flex items-center justify-between gap-4 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/10 workspace:hover:bg-dm-hover"
              >
                <span className="min-w-0 flex-1">{t(option.label)}</span>
                {language === option.value && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
