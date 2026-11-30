"use client";

import { Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import type { PlacedPerformingClip } from "@/lib/composition";
import type { GeneratedStageTemplate } from "@/lib/types";
import { Toggle } from "./Toggle";
import { useLanguage } from "@/i18n/LanguageProvider";

const GENERATED_NAMES: Record<GeneratedStageTemplate, string> = {
  street: "棱彩波谱",
  pulse: "霓虹万花筒",
  constellation: "粒子爆发",
  minimal: "极简舞台",
};

interface ClipInspectorProps {
  clip: PlacedPerformingClip;
  onChange: (
    id: string,
    patch: Partial<
      Pick<
        PlacedPerformingClip,
        | "sourceIn"
        | "timelineStart"
        | "timelineDuration"
        | "playbackRate"
        | "repeat"
      >
    >,
  ) => void;
  onDelete: (id: string) => void;
  previousEnd: number;
  nextStart: number;
  onChangeRange: (id: string, start: number, duration: number) => void;
}

function numericValue(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function TimeField({
  label,
  accessibleLabel,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  accessibleLabel: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const cancelled = useRef(false);
  return (
    <div className="rounded-dm-input border border-dm-border bg-dm-card px-3 py-2">
      <span className="block text-dm-body text-dm-accent">{label}</span>
      {editing ? (
        <input
          autoFocus
          type="number"
          required
          step="any"
          min={min}
          max={max}
          defaultValue={value}
          aria-label={accessibleLabel}
          className="mt-1 block w-full min-w-0 bg-transparent text-dm-body tabular-nums text-dm-accent outline-none"
          onFocus={(event) => event.target.select()}
          onBlur={(event) => {
            if (cancelled.current) return;
            if (!event.currentTarget.reportValidity()) return;
            const next = event.currentTarget.valueAsNumber;
            setEditing(false);
            if (next !== value) onChange(next);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            } else if (event.key === "Escape") {
              cancelled.current = true;
              setEditing(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          aria-label={accessibleLabel}
          onClick={() => {
            cancelled.current = false;
            setEditing(true);
          }}
          className="mt-1 block w-full rounded text-left text-dm-body tabular-nums text-dm-accent hover:bg-dm-hover"
        >
          {value.toFixed(1)}s
        </button>
      )}
    </div>
  );
}

export function ClipInspector({
  clip,
  onChange,
  onDelete,
  previousEnd,
  nextStart,
  onChangeRange,
}: ClipInspectorProps) {
  const { language, t, translateText } = useLanguage();
  const displayName = clip.kind === "generated" && clip.generatedTemplate
    ? GENERATED_NAMES[clip.generatedTemplate]
    : clip.name;
  const localizedName = translateText(displayName);
  const minStart = clip.kind === "generated"
    ? previousEnd
    : Math.max(previousEnd, clip.timelineStart - clip.sourceIn / clip.playbackRate);
  const maxEnd = clip.kind === "generated" || clip.repeat
    ? nextStart
    : Math.min(nextStart, clip.timelineStart + (clip.sourceDuration - clip.sourceIn) / clip.playbackRate);
  const timeFields = (
    <div className="!mt-3 grid grid-cols-2 gap-2">
      <TimeField
        label={t("开始")}
        accessibleLabel={`${localizedName} ${t("开始")}`}
        value={clip.timelineStart}
        min={minStart}
        max={clip.timelineEnd - 0.2}
        onChange={(start) => onChangeRange(clip.id, start, clip.timelineEnd - start)}
      />
      <TimeField
        label={t("结束")}
        accessibleLabel={`${localizedName} ${t("结束")}`}
        value={clip.timelineEnd}
        min={clip.timelineStart + 0.2}
        max={maxEnd}
        onChange={(end) => onChangeRange(clip.id, clip.timelineStart, end - clip.timelineStart)}
      />
    </div>
  );
  if (clip.kind === "generated") {
    return (
      <div className="space-y-4 rounded-dm-card border border-dm-border bg-dm-card p-4">
        <div className="flex min-h-7 items-center gap-3 pl-2">
          <div className="min-w-0 flex-1">
            <p
              className="truncate text-dm-item text-dm-primary"
              title={translateText(displayName)}
            >
              {translateText(displayName)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDelete(clip.id)}
            aria-label={
              language === "en"
                ? `Delete ${translateText(displayName)}`
                : `删除 ${displayName}`
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-dm-secondary transition-colors hover:bg-dm-hover hover:text-dm-primary"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        {timeFields}
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-dm-card border border-dm-border bg-dm-card p-4">
      <div className="flex min-h-7 items-center gap-3 pl-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-dm-item text-dm-primary" title={clip.name}>
            {clip.name}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDelete(clip.id)}
          aria-label={language === "en" ? `Delete ${clip.name}` : `删除 ${clip.name}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-dm-secondary transition-colors hover:bg-dm-hover hover:text-dm-primary"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {timeFields}

      {[
        {
          label: "素材入点",
          value: clip.sourceIn,
          min: 0,
          max: Math.max(0, clip.sourceDuration - 0.1),
          step: 0.1,
          key: "sourceIn" as const,
          unit: "s",
          help: "设置从原视频的哪个时间点开始播放。",
        },
        {
          label: "播放速度",
          value: clip.playbackRate,
          min: 0.25,
          max: 4,
          step: 0.05,
          key: "playbackRate" as const,
          unit: "×",
          help: "调整速度会同步改变素材在时间线中的长度。",
        },
      ].map((control, index) => (
        <label
          key={control.key}
          className={index === 0 ? "!mt-3 block" : "block"}
        >
          <span className="flex items-center justify-between text-dm-body text-dm-secondary">
            {translateText(control.label)}
            <span className="tabular-nums text-dm-primary">
              {control.value.toFixed(control.key === "playbackRate" ? 2 : 1)}
              {control.unit}
            </span>
          </span>
          <input
            type="range"
            min={control.min}
            max={control.max}
            step={control.step}
            value={control.value}
            onChange={(event) =>
              onChange(clip.id, {
                [control.key]: numericValue(event.target.value, control.value),
              })
            }
            className="mt-2 w-full accent-dm-accent"
          />
          <span className="mt-1.5 block text-dm-body leading-[22px] text-dm-secondary">
            {translateText(control.help)}
          </span>
        </label>
      ))}

      <div className="h-px bg-dm-control" />

      <div className="min-w-0 pr-3">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-dm-body font-medium text-dm-primary">{t("循环播放")}</p>
            <p className="mt-1 text-dm-body leading-[22px] text-dm-secondary">
              {t("循环原视频以填充更长的时间范围。")}
            </p>
          </div>
          <Toggle
            checked={clip.repeat === true}
            onChange={(repeat) => onChange(clip.id, { repeat })}
            label={t("循环播放")}
          />
        </div>
      </div>
    </div>
  );
}
