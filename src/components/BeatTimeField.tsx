"use client";

import { useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { adjacentBeatTime } from "@/lib/segments";
import { beatLabelTime, beatTimeLabel } from "@/lib/formations";
import { useLanguage } from "@/i18n/LanguageProvider";

export function beatTimeStep(beatTimes: number[], value: number, direction: -1 | 1, duration: number, min: number, max: number): number | null {
  if (!beatTimes.length) return null;
  const target = adjacentBeatTime(beatTimes, value, direction, duration, .001);
  return Number.isFinite(target) && target >= min && target <= max && Math.abs(target - value) > .001 ? target : null;
}

interface BeatTimeFieldProps {
  label: string;
  accessibleLabel: string;
  value: number;
  min: number;
  max: number;
  beatTimes: number[];
  duration: number;
  bpm?: number;
  offset?: number;
  onChange: (value: number) => void;
}

export function BeatTimeField({ label, accessibleLabel, value, min, max, beatTimes, duration, bpm = 120, offset = beatTimes[0] ?? 0, onChange }: BeatTimeFieldProps) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState<{ text: string; time: number | null } | null>(null);
  const cancelled = useRef(false);
  const hintId = useId();
  const editing = draft != null;
  const displayedValue = beatTimeLabel(value, bpm, offset, beatTimes);
  const parsedDraft = draft == null ? value : draft.time ?? (draft.text === displayedValue ? value : beatLabelTime(draft.text, bpm, offset, beatTimes));
  const currentValue = parsedDraft ?? value;
  const earlier = beatTimeStep(beatTimes, currentValue, -1, duration, min, max);
  const later = beatTimeStep(beatTimes, currentValue, 1, duration, min, max);
  const step = (target: number | null) => {
    if (target == null) return;
    if (editing) setDraft({ text: beatTimeLabel(target, bpm, offset, beatTimes), time: target });
    else onChange(target);
  };

  return (
    <div className="dm-field dm-beat-time relative min-w-0 rounded-dm-input border border-dm-border bg-dm-card">
      {editing ? (
        <label className="block px-3 py-2">
          <span className="block text-dm-body text-dm-accent">{label}</span>
          <input
            autoFocus
            type="text"
            placeholder="1-1"
            pattern="[1-9][0-9]*-[1-8]"
            required
            value={draft.text}
            aria-label={accessibleLabel}
            aria-describedby={hintId}
            onFocus={(event) => event.target.select()}
            onChange={(event) => {
              event.currentTarget.setCustomValidity("");
              setDraft({ text: event.target.value, time: null });
            }}
            onBlur={(event) => {
              if (cancelled.current) return;
              const valid = parsedDraft != null && parsedDraft >= min && parsedDraft <= max;
              event.currentTarget.setCustomValidity(valid ? "" : t("请输入有效范围内的八拍-拍号，例如 7-1。"));
              if (!event.currentTarget.reportValidity() || parsedDraft == null) return;
              setDraft(null);
              if (parsedDraft !== value) onChange(parsedDraft);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                event.preventDefault();
                event.stopPropagation();
                step(event.key === "ArrowUp" ? later : earlier);
              } else if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              } else if (event.key === "Escape") {
                event.preventDefault();
                cancelled.current = true;
                setDraft(null);
              }
            }}
            className="mt-1 block w-full min-w-0 bg-transparent pr-14 text-dm-body tabular-nums text-dm-accent outline-none"
          />
        </label>
      ) : (
        <button
          type="button"
          aria-label={accessibleLabel}
          onClick={() => {
            cancelled.current = false;
            setDraft({ text: displayedValue, time: value });
          }}
          className="block w-full cursor-text rounded-dm-input px-3 py-2 text-left text-dm-body text-dm-accent"
        >
          <span className="block">{label}</span>
          <span className="mt-1 block truncate pr-14 tabular-nums">{displayedValue}</span>
        </button>
      )}
      <span id={hintId} className="sr-only">{t("八拍-拍号，例如 7-1；上下方向键按拍调整。")}</span>
      <div className="dm-beat-time-steps absolute bottom-1.5 right-1.5 flex">
        {([-1, 1] as const).map((direction) => {
          const target = direction < 0 ? earlier : later;
          const description = t(direction < 0 ? "提前一拍" : "延后一拍");
          const Icon = direction < 0 ? ChevronLeft : ChevronRight;
          return (
            <button
              key={direction}
              type="button"
              disabled={target == null}
              aria-label={`${accessibleLabel} — ${description}`}
              data-tooltip={description}
              onPointerDown={(event) => { if (editing) event.preventDefault(); }}
              onClick={() => step(target)}
              className="flex h-7 w-6 items-center justify-center rounded-md text-dm-secondary hover:bg-dm-hover hover:text-dm-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
