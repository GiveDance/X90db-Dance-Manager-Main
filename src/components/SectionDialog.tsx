"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { X, Trash2, Crosshair } from "lucide-react";
import type { DanceSection } from "@/lib/types";
import { useLanguage } from "@/i18n/LanguageProvider";

interface SectionDialogProps {
  section: DanceSection;
  isNew: boolean;
  segCount: number;
  /** 当前正在播放的八拍序号（0-based），用于「设为当前八拍」 */
  currentBeatIndex: number;
  onSave: (data: { name: string; startSeg: number; endSeg: number }) => void;
  onDelete: () => void;
  onClose: () => void;
}

function Row({
  label,
  value,
  set,
  clamp,
  setToNow,
}: {
  label: string;
  value: number;
  set: (v: number) => void;
  clamp: (v: number) => number;
  setToNow: () => void;
}) {
  const { language, t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-14 shrink-0 text-dm-body text-dm-secondary">{label}</span>
      <button
        onClick={() => set(clamp(value - 1))}
        data-tooltip={t("前一个八拍")}
        aria-label={t("前一个八拍")}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-dm-border text-dm-primary hover:bg-dm-hover"
      >
        −
      </button>
      <span className="w-24 text-center text-dm-body tabular-nums text-dm-primary">
        {language === "en" ? `8-count ${value + 1}` : `第 ${value + 1} 个八拍`}
      </span>
      <button
        onClick={() => set(clamp(value + 1))}
        data-tooltip={t("后一个八拍")}
        aria-label={t("后一个八拍")}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-dm-border text-dm-primary hover:bg-dm-hover"
      >
        +
      </button>
      <button
        onClick={setToNow}
        title={t("设为当前播放到的八拍")}
        className="ml-auto flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-dm-control px-2.5 py-1.5 text-dm-body text-dm-primary hover:bg-dm-hover"
      >
        <Crosshair className="h-3.5 w-3.5" />
        {t("当前八拍")}
      </button>
    </div>
  );
}

export function SectionDialog({
  section,
  isNew,
  segCount,
  currentBeatIndex,
  onSave,
  onDelete,
  onClose,
}: SectionDialogProps) {
  const { language, t } = useLanguage();
  const [name, setName] = useState(section.name);
  const [startSeg, setStartSeg] = useState(section.startSeg);
  const [endSeg, setEndSeg] = useState(section.endSeg);

  const last = Math.max(0, segCount - 1);
  const clampS = (v: number) => Math.max(0, Math.min(v, last));
  const len = Math.max(0, endSeg - startSeg + 1);
  const valid = startSeg >= 0 && endSeg <= last && startSeg <= endSeg;

  return (
    <div className="dm-workspace fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        onClick={(e) => e.stopPropagation()}
        className="w-[min(460px,calc(100vw-2rem))] rounded-2xl border border-dm-border bg-dm-card p-4 shadow-2xl sm:p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-dm-title text-dm-primary">
            {isNew ? t("添加段落") : t("编辑段落")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            data-tooltip={t("关闭")}
            aria-label={t("关闭段落编辑")}
            className="text-dm-secondary hover:text-dm-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="mb-1 block text-dm-body text-dm-secondary">{t("段落名称")}</label>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("如：副歌 / 第一段")}
          className="mb-4 w-full rounded-lg border border-dm-border bg-dm-panel px-3 py-2 text-dm-body text-dm-primary outline-none focus:ring-1 focus:ring-dm-accent"
        />

        <div className="space-y-2.5">
          <Row label={t("起点")} value={startSeg} set={setStartSeg} clamp={clampS} setToNow={() => setStartSeg(clampS(currentBeatIndex))} />
          <Row label={t("终点")} value={endSeg} set={setEndSeg} clamp={clampS} setToNow={() => setEndSeg(clampS(currentBeatIndex))} />
        </div>

        <p className="mt-3 text-dm-body text-dm-secondary">
          {valid ? (
            <>
              {language === "en" ? (
                <>
                  <span className="font-medium text-dm-primary">{len}</span>{" "}
                  {len === 1 ? "8-count" : "8-counts"}
                </>
              ) : (
                <>共 <span className="font-medium text-dm-primary">{len}</span> 个八拍</>
              )}
            </>
          ) : (
            <span className="text-dm-error">{t("起点须不晚于终点")}</span>
          )}
        </p>

        <div className="mt-5 flex items-center justify-between">
          {!isNew ? (
            <button
              onClick={onDelete}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-dm-body text-dm-error hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" />
              {t("删除")}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-lg px-3 py-2 text-dm-body text-dm-secondary hover:text-dm-primary">
              {t("取消")}
            </button>
            <button
              onClick={() => valid && onSave({ name: name.trim() || "未命名段落", startSeg, endSeg })}
              disabled={!valid}
              className="rounded-lg bg-dm-accent px-4 py-2 text-dm-body font-medium text-dm-on-accent hover:bg-dm-hover disabled:opacity-50"
            >
              {t("保存")}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
