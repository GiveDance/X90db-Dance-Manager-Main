"use client";

import { ResizableSidePane } from "./ResizableSidePane";

import { useState } from "react";
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  FormationAudiencePosition,
  FormationChange,
  FormationPosition,
} from "@/lib/types";
import { cn } from "@/lib/cn";
import { FormationStageEditor } from "./FormationStageEditor";
import { beatLabelTime, beatTimeLabel } from "@/lib/formations";
import { useLanguage } from "@/i18n/LanguageProvider";

type Endpoint = "start" | "end";

function BeatTimeInput({
  time,
  bpm,
  offset,
  beatTimes,
  label,
  minTime,
  maxTime,
  onChange,
}: {
  time: number;
  bpm: number;
  offset: number;
  beatTimes: number[];
  label: string;
  minTime: number;
  maxTime: number;
  onChange: (time: number) => void;
}) {
  const { language, t } = useLanguage();
  const localizedLabel =
    language === "en"
      ? label
          .replace(/^走位变化 (\d+) 开始拍子$/, "Start beat for transition $1")
          .replace(/^走位变化 (\d+) 结束拍子$/, "End beat for transition $1")
      : label;
  const initialValue = beatTimeLabel(time, bpm, offset, beatTimes);
  const [value, setValue] = useState(initialValue);
  const applyTime = (nextTime: number) => {
    const boundedTime = Math.min(maxTime, Math.max(minTime, nextTime));
    setValue(beatTimeLabel(boundedTime, bpm, offset, beatTimes));
    onChange(boundedTime);
  };
  const commit = () => {
    const parsed = beatLabelTime(value, bpm, offset, beatTimes);
    if (parsed == null) {
      setValue(initialValue);
      return;
    }
    applyTime(parsed);
  };
  const step = (direction: -1 | 1) => {
    const match = value.trim().match(/^(\d+)-([1-8])$/);
    if (beatTimes.length && match) {
      const currentIndex = (Number(match[1]) - 1) * 8 + Number(match[2]) - 1;
      const nextIndex = Math.max(
        0,
        Math.min(beatTimes.length - 1, currentIndex + direction),
      );
      applyTime(beatTimes[nextIndex]);
      return;
    }
    const parsed = beatLabelTime(value, bpm, offset);
    applyTime((parsed ?? time) + direction * (60 / Math.max(1, bpm)));
  };

  return (
    <div className="dm-field flex h-9 overflow-hidden rounded-dm-input border border-dm-border bg-dm-card">
      <button
        type="button"
        aria-label={`${localizedLabel} — ${t("提前一拍")}`}
        data-tooltip={t("提前一拍")}
        onClick={() => step(-1)}
        className="flex w-8 shrink-0 items-center justify-center text-dm-secondary transition-colors hover:bg-dm-hover hover:text-dm-primary"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        aria-label={localizedLabel}
        placeholder="1-1"
        className="min-w-0 flex-1 cursor-text appearance-none border-x border-dm-border bg-transparent px-1 text-center text-dm-body tabular-nums text-dm-accent outline-none hover:bg-transparent"
      />
      <button
        type="button"
        aria-label={`${localizedLabel} — ${t("延后一拍")}`}
        data-tooltip={t("延后一拍")}
        onClick={() => step(1)}
        className="flex w-8 shrink-0 items-center justify-center text-dm-secondary transition-colors hover:bg-dm-hover hover:text-dm-primary"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function FormationKeyframeThumbnail({
  positions,
  audiencePosition,
  label,
  selected,
  onClick,
}: {
  positions: FormationPosition[];
  audiencePosition: FormationAudiencePosition;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  const { language, translateText } = useLanguage();
  const localizedLabel = translateText(label);
  const editLabel =
    language === "en"
      ? `Edit ${localizedLabel.toLocaleLowerCase("en")}${
          localizedLabel === "Initial" ? " formation" : ""
        }`
      : `编辑${label}走位`;
  return (
    <button
      type="button"
      onClick={onClick}
      data-tooltip={editLabel}
      aria-label={editLabel}
      data-formation-thumbnail={label}
      className={cn(
        "relative z-10 h-14 w-24 shrink-0 overflow-hidden rounded-lg border bg-dm-stage transition-colors",
        selected
          ? "border-dm-accent ring-1 ring-dm-accent/40"
          : "border-dm-border hover:border-dm-accent",
      )}
    >
      <FormationStageEditor
        positions={positions}
        audiencePosition={audiencePosition}
        editable={false}
        framed={false}
        onChange={() => undefined}
      />
      <span className="absolute bottom-0 left-0 rounded bg-dm-toolbar px-1 text-dm-body text-dm-primary">
        {localizedLabel}
      </span>
    </button>
  );
}

export function FormationSidebar({
  changes,
  duration,
  bpm,
  offset,
  beatTimes,
  audiencePosition,
  selected,
  onAdd,
  onDelete,
  onSelectEndpoint,
  onTimeChange,
}: {
  changes: FormationChange[];
  duration: number;
  bpm: number;
  offset: number;
  beatTimes: number[];
  audiencePosition: FormationAudiencePosition;
  selected: { id: string; endpoint: Endpoint } | null;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onSelectEndpoint: (
    id: string,
    endpoint: Endpoint,
    previewTime?: number,
  ) => void;
  onTimeChange: (id: string, endpoint: Endpoint, time: number) => void;
}) {
  const { language, t } = useLanguage();
  return (
    <ResizableSidePane
      collapsible={false}
      minWidth={310}
      defaultWidth={language === "en"
          ? "clamp(350px,30vw,420px)"
          : "clamp(310px,28vw,380px)"}
    >
      {() => (
      <>
      <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-4">
        <h2 className="text-dm-title text-dm-primary">{t("走位变化")}</h2>
        <span className="text-dm-body tabular-nums text-dm-secondary">
          {changes.length}
        </span>
      </div>

      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-3 pb-3 pt-1">
        {changes.length === 0 && (
          <div className="flex h-full min-h-48 flex-col items-center justify-center px-6 text-center">
            <p className="text-dm-body font-medium text-dm-primary">{t("暂无走位变化")}</p>
            <p className="mt-1 text-dm-body text-dm-secondary">
              {t("添加后设置目标走位与变化的开始、结束拍子。")}
            </p>
          </div>
        )}

        {changes.map((change, index) => {
          const previousChange = index > 0 ? changes[index - 1] : null;
          const sourceChange = previousChange ?? change;
          const sourceEndpoint: Endpoint = previousChange ? "end" : "start";
          const sourceLabel = previousChange ? `走位 ${index}` : "初始";
          const targetLabel = `走位 ${index + 1}`;
          const sourceSelected =
            selected?.id === sourceChange.id &&
            selected.endpoint === sourceEndpoint;
          const targetSelected =
            selected?.id === change.id && selected.endpoint === "end";
          return (
            <div
              key={change.id}
              className={cn(
                "relative rounded-dm-card border bg-dm-card p-3 transition-colors",
                sourceSelected || targetSelected
                  ? "border-dm-accent"
                  : "border-dm-border hover:border-dm-accent/50",
              )}
            >
              {index > 0 && (
                <span
                  data-shared-connector
                  className={cn(
                    "pointer-events-none absolute -top-6 left-[60px] h-[76px] border-l border-dashed",
                    sourceSelected
                      ? "border-dm-accent"
                      : "border-dm-secondary/50",
                  )}
                />
              )}
              <span
                data-transition-connector
                className="pointer-events-none absolute left-[60px] top-[114px] z-20 h-5"
              >
                <ArrowDown
                  strokeWidth={2.5}
                  className="absolute left-0 top-0 h-5 w-4 -translate-x-1/2 text-dm-accent"
                />
              </span>

              <div className="mb-3 flex h-7 items-center justify-between gap-2 pl-[108px]">
                <span className="min-w-0 flex-1 truncate text-dm-item text-dm-primary">
                  {language === "en"
                    ? `Transition ${index + 1}`
                    : `走位变化 ${index + 1}`}
                </span>
                <button
                  type="button"
                  data-tooltip={t("删除走位变化")}
                  aria-label={
                    language === "en"
                      ? `Delete transition ${index + 1}`
                      : `删除走位变化 ${index + 1}`
                  }
                  onClick={() => onDelete(change.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-dm-secondary transition-colors hover:bg-dm-hover hover:text-dm-primary"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <FormationKeyframeThumbnail
                  audiencePosition={audiencePosition}
                  positions={
                    previousChange
                      ? previousChange.endPositions
                      : change.startPositions
                  }
                  label={sourceLabel}
                  selected={sourceSelected}
                  onClick={() =>
                    onSelectEndpoint(
                      sourceChange.id,
                      sourceEndpoint,
                      change.startTime,
                    )
                  }
                />
                <div className="min-w-0 flex-1">
                  <span className="mb-1 block text-dm-body text-dm-secondary">
                    {t("开始")}
                  </span>
                  <BeatTimeInput
                    key={`${change.id}-start-${change.startTime}-${bpm}-${offset}`}
                    time={change.startTime}
                    bpm={bpm}
                    offset={offset}
                    beatTimes={beatTimes}
                    label={`走位变化 ${index + 1} 开始拍子`}
                    minTime={0}
                    maxTime={duration || Number.POSITIVE_INFINITY}
                    onChange={(nextTime) =>
                      onTimeChange(change.id, "start", nextTime)
                    }
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <FormationKeyframeThumbnail
                  audiencePosition={audiencePosition}
                  positions={change.endPositions}
                  label={targetLabel}
                  selected={targetSelected}
                  onClick={() =>
                    onSelectEndpoint(change.id, "end", change.endTime)
                  }
                />
                <div className="min-w-0 flex-1">
                  <span className="mb-1 block text-dm-body text-dm-secondary">
                    {t("结束")}
                  </span>
                  <BeatTimeInput
                    key={`${change.id}-end-${change.endTime}-${bpm}-${offset}`}
                    time={change.endTime}
                    bpm={bpm}
                    offset={offset}
                    beatTimes={beatTimes}
                    label={`走位变化 ${index + 1} 结束拍子`}
                    minTime={
                      beatTimes.find(
                        (time) => time > change.startTime + 0.001,
                      ) ??
                      Math.min(
                        duration || Number.POSITIVE_INFINITY,
                        change.startTime + 60 / Math.max(1, bpm),
                      )
                    }
                    maxTime={duration || Number.POSITIVE_INFINITY}
                    onChange={(nextTime) =>
                      onTimeChange(
                        change.id,
                        "end",
                        Math.min(
                          duration || Number.POSITIVE_INFINITY,
                          nextTime,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="shrink-0 p-3">
        <button
          type="button"
          onClick={onAdd}
          data-tooltip={t("添加走位变化")}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dm-border py-3 text-dm-body font-medium text-dm-primary transition-colors hover:bg-dm-hover"
        >
          <Plus className="h-4 w-4" />
          {t("添加走位变化")}
        </button>
      </div>
      </>
      )}
    </ResizableSidePane>
  );
}
