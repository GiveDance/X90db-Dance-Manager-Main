"use client";

import { useCallback, useState } from "react";
import type { TimelineIssue } from "@/features/motion-analyzer/types";
import { useLanguage } from "@/i18n/LanguageProvider";

interface TimelineProps {
  currentFrame: number;
  totalFrames: number;
  isPlaying: boolean;
  onFrameChange: (frame: number) => void;
  onPlayPause: () => void;
  similarities?: number[];
  issues?: TimelineIssue[];
  playbackSpeed?: number;
  onSpeedChange?: (speed: number) => void;
  alignmentOffset?: number;
  onAlignmentOffsetChange?: (offset: number) => void;
  fps?: number;
  syncMethod?: "audio" | "motion";
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1] as const;

const issueColors: Record<string, string> = {
  timing: "bg-dm-accent",
  pose: "bg-dm-repeat",
  range: "bg-amber-400",
  missing: "bg-dm-error",
  highlight: "bg-emerald-400",
};

const issueDotBorder: Record<string, string> = {
  timing: "ring-dm-accent/30",
  pose: "ring-dm-repeat/30",
  range: "ring-amber-400/30",
  missing: "ring-dm-error/30",
  highlight: "ring-emerald-400/30",
};

export function Timeline({
  currentFrame,
  totalFrames,
  isPlaying,
  onFrameChange,
  onPlayPause,
  similarities,
  issues,
  playbackSpeed = 1,
  onSpeedChange,
  alignmentOffset = 0,
  onAlignmentOffsetChange,
  fps = 10,
  syncMethod,
}: TimelineProps) {
  const { language, t, translateText } = useLanguage();
  const progress = totalFrames > 0 ? (currentFrame / (totalFrames - 1)) * 100 : 0;
  const [hoveredIssue, setHoveredIssue] = useState<TimelineIssue | null>(null);

  const handleScrub = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onFrameChange(parseInt(e.target.value, 10));
    },
    [onFrameChange]
  );

  return (
    <div className="flex flex-col gap-3 rounded-dm-card border border-dm-border bg-dm-card p-4">
      {/* Similarity heatmap */}
      {similarities && similarities.length > 0 && (
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-dm-track">
          {similarities.map((score, i) => {
            const hue = (score / 100) * 120;
            return (
              <div key={i} className="flex-1" style={{ backgroundColor: `hsl(${hue}, 70%, 45%)` }} />
            );
          })}
        </div>
      )}

      {/* Issue markers row */}
      {issues && issues.length > 0 && totalFrames > 0 && (
        <div className="relative h-5 w-full">
          {issues.map((issue, i) => {
            const leftPct = (issue.frame / (totalFrames - 1)) * 100;
            return (
              <button
                key={i}
                type="button"
                aria-label={translateText(issue.title)}
                className={`absolute top-0.5 -translate-x-1/2 h-4 w-4 rounded-full ring-2 ${issueColors[issue.type]} ${issueDotBorder[issue.type]} cursor-pointer transition-transform hover:scale-150 z-10`}
                style={{ left: `${leftPct}%` }}
                onClick={() => onFrameChange(issue.frame)}
                onMouseEnter={() => setHoveredIssue(issue)}
                onMouseLeave={() => setHoveredIssue(null)}
                onFocus={() => setHoveredIssue(issue)}
                onBlur={() => setHoveredIssue(null)}
                title={translateText(issue.title)}
              />
            );
          })}
          {/* Tooltip */}
          {hoveredIssue && (
            <div
              className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 max-w-full rounded-lg border border-dm-border bg-dm-control px-3 py-2 text-dm-body text-dm-primary shadow-lg"
            >
              <span className="font-medium">{translateText(hoveredIssue.title)}</span>
              <span className="text-dm-secondary ml-1.5">
                {translateText(hoveredIssue.description)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onPlayPause}
          aria-label={t("播放 / 暂停对比")}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-dm-border bg-dm-control text-dm-primary hover:bg-dm-hover transition-colors shrink-0"
        >
          {isPlaying ? (
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
            </svg>
          ) : (
            <svg className="h-4 w-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        {/* Speed selector */}
        {onSpeedChange && (
          <div className="flex items-center gap-1 shrink-0">
            {SPEED_OPTIONS.map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => onSpeedChange(speed)}
                aria-label={
                  language === "en"
                    ? `Playback speed ${speed}×`
                    : `播放速度 ${speed}倍`
                }
                aria-pressed={playbackSpeed === speed}
                className={`px-2 py-1 rounded-md text-dm-body font-medium tabular-nums transition-colors ${
                  playbackSpeed === speed
                    ? "bg-dm-accent text-dm-on-accent"
                    : "text-dm-secondary hover:text-dm-primary hover:bg-dm-hover"
                }`}
              >
                {speed}×
              </button>
            ))}
          </div>
        )}

        <input
          type="range"
          min={0}
          max={Math.max(0, totalFrames - 1)}
          value={currentFrame}
          onChange={handleScrub}
          aria-label={t("复盘时间线")}
          aria-valuetext={
            language === "en"
              ? `Frame ${currentFrame + 1} of ${totalFrames}`
              : `第 ${currentFrame + 1} 帧，共 ${totalFrames} 帧`
          }
          className="min-w-20 flex-1 h-1.5 appearance-none rounded-full bg-dm-track cursor-pointer
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:h-4
            [&::-webkit-slider-thumb]:w-4
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:bg-dm-accent
            [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:border-0
            [&::-moz-range-thumb]:bg-dm-accent
          "
        />

        <span className="text-dm-body tabular-nums text-dm-secondary min-w-[60px] text-right">
          {currentFrame + 1} / {totalFrames}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 w-full rounded-full bg-dm-track overflow-hidden">
        <div
          className="h-full bg-dm-accent transition-[width] duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Manual alignment offset */}
      {onAlignmentOffsetChange && (
        <div className="flex flex-wrap items-center gap-2.5 border-t border-dm-border pt-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-dm-body text-dm-secondary">{t("对齐微调")}</span>
            {syncMethod && (
              <span className={`text-dm-body px-1.5 py-0.5 rounded-full font-medium ${
                syncMethod === "audio"
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                  : "bg-dm-toggle text-dm-accent border border-dm-accent/20"
              }`}>
                {syncMethod === "audio" ? t("♪ 音乐对齐") : t("◎ 动作对齐")}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onAlignmentOffsetChange(alignmentOffset - 5)}
            aria-label={t("向前调5帧")}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-dm-border bg-dm-control text-dm-primary hover:bg-dm-hover text-dm-body transition-colors"
            title={t("向前调5帧")}
          >
            ⟪
          </button>
          <button
            type="button"
            onClick={() => onAlignmentOffsetChange(alignmentOffset - 1)}
            aria-label={t("向前调1帧")}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-dm-border bg-dm-control text-dm-primary hover:bg-dm-hover text-dm-body transition-colors"
            title={t("向前调1帧")}
          >
            ◀
          </button>
          <span className="text-dm-body tabular-nums text-dm-primary min-w-[80px] text-center">
            {alignmentOffset >= 0 ? "+" : ""}
            {alignmentOffset}{" "}
            {language === "en"
              ? Math.abs(alignmentOffset) === 1
                ? "frame"
                : "frames"
              : t("帧")}
            <span className="text-dm-secondary ml-1">
              ({alignmentOffset >= 0 ? "+" : ""}{(alignmentOffset / fps).toFixed(1)}s)
            </span>
          </span>
          <button
            type="button"
            onClick={() => onAlignmentOffsetChange(alignmentOffset + 1)}
            aria-label={t("向后调1帧")}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-dm-border bg-dm-control text-dm-primary hover:bg-dm-hover text-dm-body transition-colors"
            title={t("向后调1帧")}
          >
            ▶
          </button>
          <button
            type="button"
            onClick={() => onAlignmentOffsetChange(alignmentOffset + 5)}
            aria-label={t("向后调5帧")}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-dm-border bg-dm-control text-dm-primary hover:bg-dm-hover text-dm-body transition-colors"
            title={t("向后调5帧")}
          >
            ⟫
          </button>
          {alignmentOffset !== 0 && (
            <button
              type="button"
              onClick={() => onAlignmentOffsetChange(0)}
              className="rounded-md px-2 py-1 text-dm-body text-dm-accent hover:bg-dm-hover hover:text-dm-primary transition-colors ml-1"
            >
              {t("重置")}
            </button>
          )}
        </div>
      )}

      {/* Legend */}
      {issues && issues.length > 0 && (
        <div className="flex flex-wrap gap-3 pt-1">
          {[
            { type: "highlight", label: "表现优秀" },
            { type: "timing", label: "节奏" },
            { type: "pose", label: "体态" },
            { type: "range", label: "幅度" },
          ].map(({ type, label }) => {
            const count = issues.filter((i) => i.type === type).length;
            if (count === 0) return null;
            return (
              <div key={type} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${issueColors[type]}`} />
                <span className="text-dm-body text-dm-secondary">
                  {language === "en" && type === "highlight"
                    ? "Highlights"
                    : translateText(label)}{" "}
                  ({count})
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
