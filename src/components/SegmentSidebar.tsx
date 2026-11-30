"use client";

import { memo, useEffect, useRef } from "react";
import {
  Repeat,
  Plus,
  BarChart3,
  Pencil,
  Loader2,
  Check,
} from "lucide-react";
import { SegmentThumbnail } from "./SegmentThumbnail";
import type { ThumbnailGenerator } from "@/lib/thumbnailGenerator";
import { MARKER_COLORS, type DanceSection, type Marker, type Segment } from "@/lib/types";
import { sectionTimeRange } from "@/lib/segments";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/i18n/LanguageProvider";
import { localizeSectionName } from "@/i18n/sectionNames";
import { ResizableSidePane } from "./ResizableSidePane";

export type SidebarTab = "beat" | "section";

interface SegmentSidebarProps {
  tab: SidebarTab;
  onTabChange: (t: SidebarTab) => void;
  segments: Segment[];
  markers: Marker[];
  generator: ThumbnailGenerator | null;

  // 八拍
  activeIndex: number;
  beatLoopKey: number | null;
  onJump: (seg: Segment) => void;
  onToggleBeatLoop: (index: number, seg: Segment) => void;
  selectedBeatIndices: number[];
  onToggleBeatSelection: (index: number) => void;
  onCreateSectionFromSelection: () => void;

  // 段落
  sections: DanceSection[];
  activeSectionIndex: number;
  sectionLoopKey: number | null;
  detectingSections: boolean;
  onJumpSection: (index: number) => void;
  onToggleSectionLoop: (index: number) => void;
  onEditSection: (index: number) => void;
  onAddSection: () => void;
}

function SegmentSidebarImpl(props: SegmentSidebarProps) {
  const { language, t, translateText } = useLanguage();
  const {
    tab,
    onTabChange,
    segments,
    markers,
    generator,
    activeIndex,
    beatLoopKey,
    onJump,
    onToggleBeatLoop,
    selectedBeatIndices,
    onToggleBeatSelection,
    onCreateSectionFromSelection,
    sections,
    activeSectionIndex,
    sectionLoopKey,
    detectingSections,
    onJumpSection,
    onToggleSectionLoop,
    onEditSection,
    onAddSection,
  } = props;

  const activeRef = useRef<HTMLButtonElement>(null);
  const lastActive = useRef(-1);
  const sortedSelection = [...selectedBeatIndices].sort((a, b) => a - b);
  const selectionIsContinuous = sortedSelection.every(
    (index, position) => index === sortedSelection[0] + position,
  );

  // 八拍 tab：自动定位到当前段
  useEffect(() => {
    if (tab !== "beat") return;
    if (
      activeRef.current &&
      activeIndex !== lastActive.current
    ) {
      lastActive.current = activeIndex;
      activeRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeIndex, tab]);

  return (
    <ResizableSidePane>
      {(toggleButton) => (
      <>
      <div className="relative flex min-h-16 flex-wrap items-center justify-between gap-2 px-3 py-4">
        <div className="flex min-w-0 items-center gap-2">
          {toggleButton}
          <h2 className="min-w-0 text-dm-title text-dm-primary">{t("舞蹈分段")}</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="dm-segmented">
            {(
              [
                ["beat", "八拍"],
                ["section", "段落"],
              ] as [SidebarTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => onTabChange(key)}
                className={cn(
                  "rounded-md px-3 py-1 transition-colors",
                  tab === key ? "bg-dm-accent text-dm-on-accent" : "text-dm-secondary hover:text-dm-primary",
                )}
              >
                {translateText(label)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === "beat" ? (
        <>
          <div data-seg-scroll className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-3 pt-2">
              <div className="space-y-2">
                {segments.map((seg, i) => {
              const isActive = i === activeIndex;
              const isLooping = beatLoopKey === i;
              const isSelected = selectedBeatIndices.includes(i);
              const segMarkers = markers.filter((m) => m.time >= seg.start && m.time < seg.end);
              return (
                <button
                  key={seg.num}
                  ref={isActive ? activeRef : undefined}
                  onClick={() => onJump(seg)}
                  className={cn(
                    "group/beat flex w-full items-center gap-3 rounded-dm-card border p-4 text-left transition-colors",
                    isActive
                      ? "dm-segment-selected border-dm-accent"
                      : isSelected
                        ? "border-dm-accent/40 bg-dm-toggle"
                      : "border-dm-border bg-dm-card",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded text-dm-micro font-medium",
                      isActive ? "bg-dm-accent text-dm-on-accent" : "bg-dm-control text-dm-secondary",
                    )}
                  >
                    {seg.num}
                  </span>
                  <SegmentThumbnail generator={generator} time={seg.start} num={seg.num} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-dm-item text-dm-primary">
                        {language === "en" ? `8-count ${seg.num}` : `8拍 ${seg.num}`}
                      </span>
                      {isActive && <BarChart3 className="h-3.5 w-3.5 text-dm-accent" />}
                    </div>
                    <div className={cn("truncate text-dm-body tabular-nums", isActive ? "text-dm-accent" : "text-dm-secondary")}>
                      {formatTime(seg.start)} - {formatTime(seg.end)}
                    </div>
                    {segMarkers.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                        {segMarkers.map((m) => (
                          <span key={m.id} className="flex items-center gap-1 text-dm-body text-dm-secondary">
                            <span className={cn("h-1.5 w-1.5 rounded-full", MARKER_COLORS[m.color].dot)} />
                            {m.label || m.text}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="flex shrink-0 items-center gap-0.5">
                    <span
                      role="checkbox"
                      aria-checked={isSelected}
                      aria-label={
                        language === "en"
                          ? `${isSelected ? "Deselect" : "Select"} 8-count ${seg.num}`
                          : isSelected
                            ? `取消选择第 ${seg.num} 个八拍`
                            : `选择第 ${seg.num} 个八拍`
                      }
                      tabIndex={0}
                      data-tooltip={isSelected ? t("取消选择") : t("选择该八拍")}
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggleBeatSelection(i);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          event.stopPropagation();
                          onToggleBeatSelection(i);
                        }
                      }}
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dm-accent",
                        isSelected
                          ? "bg-dm-toggle text-dm-accent hover:bg-dm-control"
                          : "text-dm-secondary opacity-0 hover:bg-dm-hover hover:text-dm-primary group-hover/beat:opacity-100 focus-visible:opacity-100",
                      )}
                    >
                      {isSelected ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-[3px] border border-current" />
                      )}
                    </span>
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={isLooping ? t("关闭单段循环") : t("循环当前 8 拍")}
                      aria-pressed={isLooping}
                      data-tooltip={isLooping ? t("关闭单段循环") : t("循环当前 8 拍")}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBeatLoop(i, seg);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          onToggleBeatLoop(i, seg);
                        }
                      }}
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dm-accent",
                        isLooping
                          ? "bg-dm-toggle text-dm-repeat hover:bg-dm-control"
                          : "text-dm-secondary opacity-0 hover:bg-dm-hover hover:text-dm-primary group-hover/beat:opacity-100 focus-visible:opacity-100",
                      )}
                    >
                      <Repeat className="h-4 w-4" />
                    </span>
                  </span>
                </button>
              );
                })}
              </div>
          </div>
          {selectedBeatIndices.length > 0 ? (
            <div className="p-3">
              <button
                type="button"
                disabled={!selectionIsContinuous}
                aria-disabled={!selectionIsContinuous}
                aria-live="polite"
                title={
                  selectionIsContinuous
                    ? t("将选中的连续八拍添加为段落")
                    : t("请选择连续的八拍")
                }
                onClick={onCreateSectionFromSelection}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-dm-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-dm-panel",
                  selectionIsContinuous
                    ? "border-dm-accent bg-dm-accent text-dm-on-accent hover:border-dm-accent hover:bg-dm-hover"
                    : "cursor-not-allowed border-dm-border bg-dm-control text-dm-primary",
                )}
              >
                <Plus className="h-4 w-4" />
                {selectionIsContinuous
                  ? t("添加选中八拍为段落")
                  : t("添加连续八拍为段落")}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-5 py-3 text-dm-body text-dm-secondary">
              <Repeat className="h-3.5 w-3.5" />
              {t("点击循环图标可开启当前 8 拍的单段循环")}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="scrollbar-thin flex-1 space-y-2 overflow-y-auto px-3 py-1">
            {detectingSections ? (
              <div className="flex items-center justify-center gap-2 py-10 text-dm-body text-dm-secondary">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("正在识别段落…")}
              </div>
            ) : sections.length === 0 ? (
              <p className="px-2 py-8 text-center text-dm-body text-dm-secondary">
                {t("还没有段落。点下方「手动添加段落」自己划分。")}
              </p>
            ) : (
              sections.map((sec, i) => {
                const r = sectionTimeRange(sec, segments);
                const isActive = i === activeSectionIndex;
                const isLooping = sectionLoopKey === i;
                const beats = sec.endSeg - sec.startSeg + 1;
                const displayName = localizeSectionName(
                  sec,
                  language,
                  translateText,
                );
                return (
                  <button
                    key={sec.id}
                    onClick={() => onJumpSection(i)}
                    className={cn(
                      "group/section flex w-full items-center gap-3 rounded-dm-card border p-4 text-left transition-colors",
                      isActive
                        ? "dm-segment-selected border-dm-accent"
                        : "border-dm-border bg-dm-card",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-dm-item font-medium text-dm-primary">
                        {displayName}
                      </div>
                      <div className="text-dm-body tabular-nums text-dm-secondary">
                        {r ? `${formatTime(r.start)} - ${formatTime(r.end)}` : "—"}
                        <span className="ml-2 text-dm-secondary">
                          ·{" "}
                          {language === "en"
                            ? `${beats} ${beats === 1 ? "8-count" : "8-counts"}`
                            : `${beats} ${t("个八拍")}`}
                        </span>
                      </div>
                    </div>
                    <span className="flex shrink-0 items-center gap-0.5">
                      <span
                        role="button"
                        tabIndex={0}
                        title={t("编辑段落")}
                        aria-label={t("编辑段落")}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditSection(i);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            onEditSection(i);
                          }
                        }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-dm-secondary opacity-0 transition-colors hover:bg-dm-hover hover:text-dm-primary group-hover/section:opacity-100 group-focus-visible/section:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dm-accent"
                      >
                        <Pencil className="h-4 w-4" />
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        title={isLooping ? t("关闭段落循环") : t("循环该段落")}
                        aria-label={isLooping ? t("关闭段落循环") : t("循环该段落")}
                        aria-pressed={isLooping}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSectionLoop(i);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            onToggleSectionLoop(i);
                          }
                        }}
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dm-accent",
                          isLooping
                            ? "bg-dm-toggle text-dm-repeat hover:bg-dm-control"
                            : "text-dm-secondary opacity-0 hover:bg-dm-hover hover:text-dm-primary group-hover/section:opacity-100 group-focus-visible/section:opacity-100 focus-visible:opacity-100",
                        )}
                      >
                        <Repeat className="h-4 w-4" />
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
          <div className="p-3">
            <button
              onClick={onAddSection}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dm-border py-3 text-dm-body font-medium text-dm-primary transition-colors hover:bg-dm-hover hover:text-dm-primary"
            >
              <Plus className="h-4 w-4" />
              {t("手动添加段落")}
            </button>
          </div>
        </>
      )}
      </>
      )}
    </ResizableSidePane>
  );
}

// memo：避免播放时（currentTime 每帧变化导致 Player 重渲染）八拍长列表跟着每帧重渲染。
export const SegmentSidebar = memo(SegmentSidebarImpl);
