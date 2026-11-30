"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";

const MIN_TOP = 216;
const MIN_BOTTOM = 240;

export function ResizableVerticalSplit({ top, bottom }: { top: ReactNode; bottom: ReactNode }) {
  const { t } = useLanguage();
  const topId = useId();
  const bottomId = useId();
  const splitRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ y: number; height: number; previous: number | null } | null>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [metrics, setMetrics] = useState({ total: MIN_TOP + MIN_BOTTOM, top: MIN_TOP });

  useEffect(() => {
    const split = splitRef.current;
    const first = topRef.current;
    if (!split || !first) return;
    const observer = new ResizeObserver(() => {
      setMetrics({
        total: split.getBoundingClientRect().height,
        top: first.getBoundingClientRect().height,
      });
    });
    observer.observe(split);
    observer.observe(first);
    return () => observer.disconnect();
  }, []);

  const maxTop = Math.max(MIN_TOP, metrics.total - MIN_BOTTOM);
  const clampHeight = (height: number) => Math.max(MIN_TOP, Math.min(maxTop, height));

  return (
    <div ref={splitRef} className="flex min-h-[456px] flex-1 flex-col" data-formation-split>
      <div
        id={topId}
        ref={topRef}
        className="flex min-h-[216px] flex-col"
        style={{ flex: ratio === null ? "3 1 0" : `0 0 ${clampHeight(ratio * metrics.total)}px` }}
      >
        {top}
      </div>
      <div
        role="separator"
        tabIndex={0}
        aria-label={t("调整视频与走位区域高度")}
        aria-orientation="horizontal"
        aria-controls={`${topId} ${bottomId}`}
        aria-valuemin={MIN_TOP}
        aria-valuemax={Math.round(maxTop)}
        aria-valuenow={Math.round(metrics.top)}
        className="group relative z-30 -my-1 h-2 shrink-0 cursor-row-resize touch-none focus-visible:outline-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus();
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = {
            y: event.clientY,
            height: topRef.current?.getBoundingClientRect().height ?? metrics.top,
            previous: ratio,
          };
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (drag) setRatio(clampHeight(drag.height + event.clientY - drag.y) / metrics.total);
        }}
        onPointerUp={(event) => {
          dragRef.current = null;
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerCancel={() => {
          if (dragRef.current) setRatio(dragRef.current.previous);
          dragRef.current = null;
        }}
        onLostPointerCapture={() => { dragRef.current = null; }}
        onKeyDown={(event) => {
          if (["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            event.stopPropagation();
            const step = event.shiftKey ? 40 : 16;
            setRatio((previous) => clampHeight(event.key === "Home" ? MIN_TOP
              : event.key === "End" ? maxTop
              : (previous === null ? metrics.top : clampHeight(previous * metrics.total))
                + (event.key === "ArrowDown" ? step : -step)) / metrics.total);
          } else if (event.key === "Escape" && dragRef.current) {
            setRatio(dragRef.current.previous);
            dragRef.current = null;
            event.stopPropagation();
          }
        }}
      >
        <span className="absolute inset-0">
          <span className="absolute inset-x-0 top-[3px] h-0.5 bg-transparent transition-colors group-hover:bg-dm-accent group-focus-visible:bg-dm-accent group-active:bg-dm-accent" />
        </span>
      </div>
      <div id={bottomId} className="flex min-h-[240px] flex-[2] flex-col">
        {bottom}
      </div>
    </div>
  );
}
