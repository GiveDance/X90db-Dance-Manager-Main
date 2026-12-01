"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/i18n/LanguageProvider";

const ZOOM_LEVELS = [1, 1.5, 2, 3, 4, 6, 8] as const;
const BEATS_PER_EIGHT_COUNT = 8;
const MAX_VISIBLE_EIGHT_COUNTS = 12;

export function shouldCondenseTimelineBeats(
  beatCount: number,
  zoom: number,
) {
  const visibleEightCounts =
    beatCount / BEATS_PER_EIGHT_COUNT / Math.max(zoom, 1);
  return visibleEightCounts > MAX_VISIBLE_EIGHT_COUNTS;
}

export function shouldShowTimelineBeat(
  index: number,
  beatCount: number,
  zoom: number,
) {
  if (!shouldCondenseTimelineBeats(beatCount, zoom)) return true;
  const beatInEightCount = index % BEATS_PER_EIGHT_COUNT;
  return beatInEightCount === 0 || beatInEightCount === 4;
}

export function useTimelineNavigation(contentKey: number) {
  const viewportId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const scrollbarRef = useRef<HTMLDivElement>(null);
  const scrollbarDragRef = useRef<{
    pointerId: number;
    grabOffset: number;
  } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [scrollMetrics, setScrollMetrics] = useState({
    position: 0,
    visibleRatio: 1,
  });

  const syncScrollMetrics = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    setScrollMetrics({
      position: maxScroll > 0 ? viewport.scrollLeft / maxScroll : 0,
      visibleRatio: Math.min(
        1,
        viewport.clientWidth / Math.max(1, viewport.scrollWidth),
      ),
    });
  };

  const changeZoom = (direction: -1 | 1) => {
    const currentIndex = ZOOM_LEVELS.indexOf(
      zoom as (typeof ZOOM_LEVELS)[number],
    );
    const nextIndex = Math.max(
      0,
      Math.min(ZOOM_LEVELS.length - 1, currentIndex + direction),
    );
    const nextZoom = ZOOM_LEVELS[nextIndex];
    if (nextZoom === zoom) return;
    const viewport = viewportRef.current;
    const anchor = viewport
      ? (viewport.scrollLeft + viewport.clientWidth / 2) /
        Math.max(1, viewport.scrollWidth)
      : 0;
    setZoom(nextZoom);
    requestAnimationFrame(() => {
      if (!viewport) return;
      viewport.scrollLeft = Math.max(
        0,
        anchor * viewport.scrollWidth - viewport.clientWidth / 2,
      );
      syncScrollMetrics();
    });
  };

  useEffect(() => {
    const frame = requestAnimationFrame(syncScrollMetrics);
    const observer = new ResizeObserver(syncScrollMetrics);
    if (viewportRef.current) observer.observe(viewportRef.current);
    window.addEventListener("resize", syncScrollMetrics);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", syncScrollMetrics);
    };
  }, [zoom, contentKey]);

  const updateScrollFromPointer = (clientX: number, grabOffset: number) => {
    const viewport = viewportRef.current;
    const scrollbar = scrollbarRef.current;
    if (!viewport || !scrollbar) return;
    const rect = scrollbar.getBoundingClientRect();
    const thumbWidth = rect.width * scrollMetrics.visibleRatio;
    const travel = Math.max(0, rect.width - thumbWidth);
    if (travel === 0) return;
    const thumbLeft = Math.max(
      0,
      Math.min(travel, clientX - rect.left - grabOffset),
    );
    viewport.scrollLeft =
      (thumbLeft / travel) *
      Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  };

  const onScrollbarPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (scrollMetrics.visibleRatio >= 1) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const thumbWidth = rect.width * scrollMetrics.visibleRatio;
    const thumbLeft = (rect.width - thumbWidth) * scrollMetrics.position;
    const pointerX = event.clientX - rect.left;
    const grabOffset =
      pointerX >= thumbLeft && pointerX <= thumbLeft + thumbWidth
        ? pointerX - thumbLeft
        : thumbWidth / 2;
    scrollbarDragRef.current = {
      pointerId: event.pointerId,
      grabOffset,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    updateScrollFromPointer(event.clientX, grabOffset);
  };

  const onScrollbarPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = scrollbarDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    updateScrollFromPointer(event.clientX, drag.grabOffset);
  };

  const onScrollbarPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (scrollbarDragRef.current?.pointerId !== event.pointerId) return;
    scrollbarDragRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  const onScrollbarKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const viewport = viewportRef.current;
    if (!viewport || scrollMetrics.visibleRatio >= 1) return;
    const maximum = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const step = Math.max(24, viewport.clientWidth / 10);
    const destinations: Record<string, number> = {
      ArrowLeft: viewport.scrollLeft - step,
      ArrowRight: viewport.scrollLeft + step,
      PageUp: viewport.scrollLeft - viewport.clientWidth * .9,
      PageDown: viewport.scrollLeft + viewport.clientWidth * .9,
      Home: 0,
      End: maximum,
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    event.stopPropagation();
    viewport.scrollLeft = Math.max(0, Math.min(maximum, destinations[event.key]));
    syncScrollMetrics();
  };

  return {
    zoom,
    viewportId,
    viewportRef,
    scrollbarRef,
    scrollMetrics,
    syncScrollMetrics,
    changeZoom,
    onScrollbarPointerDown,
    onScrollbarPointerMove,
    onScrollbarPointerUp,
    onScrollbarKeyDown,
    onScrollbarPointerCancel: () => {
      scrollbarDragRef.current = null;
    },
  };
}

export type TimelineNavigationState = ReturnType<typeof useTimelineNavigation>;

export function TimelineNavigationControls({
  navigation,
  className,
}: {
  navigation: TimelineNavigationState;
  className?: string;
}) {
  const { t } = useLanguage();
  const {
    zoom,
    viewportId,
    scrollbarRef,
    scrollMetrics,
    changeZoom,
    onScrollbarPointerDown,
    onScrollbarPointerMove,
    onScrollbarPointerUp,
    onScrollbarPointerCancel,
    onScrollbarKeyDown,
  } = navigation;

  return (
    <div
      data-timeline-navigation
      role="group"
      aria-label={t("时间线缩放与滚动")}
      className={cn(
        "mt-2 flex h-9 items-center rounded-lg border border-dm-border bg-dm-control",
        className,
      )}
    >
      <div className="flex h-full shrink-0 items-center px-1">
        <button
          type="button"
          disabled={zoom === ZOOM_LEVELS[0]}
          aria-label={t("缩小时间线")}
          data-tooltip={t("缩小时间线")}
          onClick={() => changeZoom(-1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-dm-primary transition-colors hover:bg-dm-hover active:bg-dm-control disabled:cursor-not-allowed disabled:text-dm-secondary"
        >
          <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
        <span className="w-11 text-center text-dm-body font-medium tabular-nums text-dm-primary">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          disabled={zoom === ZOOM_LEVELS.at(-1)}
          aria-label={t("放大时间线")}
          data-tooltip={t("放大时间线")}
          onClick={() => changeZoom(1)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-dm-primary transition-colors hover:bg-dm-hover active:bg-dm-control disabled:cursor-not-allowed disabled:text-dm-secondary"
        >
          <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
      <span className="h-4 w-px shrink-0 bg-dm-secondary/40" aria-hidden="true" />
      <div className="flex h-full min-w-0 flex-1 items-center px-3">
        <div
          ref={scrollbarRef}
          role="scrollbar"
          data-fit={zoom === 1}
          aria-label={t("移动时间线")}
          aria-controls={viewportId}
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(scrollMetrics.position * 100)}
          aria-valuetext={scrollMetrics.visibleRatio >= 1 ? t("时间线已完整显示") : `${Math.round(scrollMetrics.position * 100)}%`}
          aria-disabled={scrollMetrics.visibleRatio >= 1}
          tabIndex={scrollMetrics.visibleRatio < 1 ? 0 : -1}
          onKeyDown={onScrollbarKeyDown}
          onPointerDown={onScrollbarPointerDown}
          onPointerMove={onScrollbarPointerMove}
          onPointerUp={onScrollbarPointerUp}
          onPointerCancel={onScrollbarPointerCancel}
          className={cn(
            "dm-timeline-scrollbar group/scrollbar relative h-6 flex-1 touch-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dm-accent",
            scrollMetrics.visibleRatio < 1
              ? "cursor-ew-resize"
              : "cursor-default",
          )}
        >
          <span aria-hidden="true" className="dm-timeline-track absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-dm-stage" />
          <span
            aria-hidden="true"
            className={cn(
              "dm-timeline-thumb absolute top-1/2 h-3 -translate-y-1/2 rounded-full transition-colors",
              scrollMetrics.visibleRatio < 1
                ? "bg-dm-secondary group-hover/scrollbar:bg-dm-accent group-focus-visible/scrollbar:bg-dm-accent"
                : "bg-dm-secondary",
            )}
            style={{
              left: `${scrollMetrics.position * (1 - scrollMetrics.visibleRatio) * 100}%`,
              width: `${scrollMetrics.visibleRatio * 100}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
