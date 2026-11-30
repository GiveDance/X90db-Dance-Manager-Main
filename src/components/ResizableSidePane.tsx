"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

export function ResizableSidePane({
  children,
  defaultWidth: preferredWidth,
  minWidth = 320,
  collapsible = true,
}: {
  children: (toggleButton: ReactNode) => ReactNode;
  defaultWidth?: string;
  minWidth?: number;
  collapsible?: boolean;
}) {
  const { language, t } = useLanguage();
  const contentId = useId();
  const paneRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ x: number; width: number; previous: number | null } | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [metrics, setMetrics] = useState({ width: 400, max: 640, desktop: true });

  useEffect(() => {
    const pane = paneRef.current;
    const parent = pane?.parentElement;
    if (!pane || !parent) return;
    const observer = new ResizeObserver(() => {
      setMetrics({
        width: Math.round(pane.getBoundingClientRect().width),
        max: Math.max(minWidth, Math.min(640, Math.floor(parent.getBoundingClientRect().width - 400))),
        desktop: window.matchMedia("(min-width: 961px)").matches,
      });
    });
    observer.observe(pane);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [minWidth]);

  const clampWidth = (value: number) => Math.max(minWidth, Math.min(metrics.max, value));
  const defaultWidth = preferredWidth ?? (language === "en"
    ? "clamp(400px,30vw,460px)"
    : "clamp(360px,28vw,440px)");
  const expandedWidth = width === null ? defaultWidth : `${width}px`;
  const toggleButton = (
    <button
      type="button"
      aria-label={t(collapsed ? "展开侧栏" : "收起侧栏")}
      title={t(collapsed ? "展开侧栏" : "收起侧栏")}
      aria-expanded={!collapsed}
      aria-controls={contentId}
      onClick={() => setCollapsed((value) => !value)}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-dm-secondary transition-colors hover:bg-dm-hover hover:text-dm-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dm-accent"
    >
      {collapsed ? <PanelRightOpen className="h-4 w-4" /> : <PanelRightClose className="h-4 w-4" />}
    </button>
  );

  return (
    <aside
      ref={paneRef}
      data-collapsed={collapsed}
      className="dm-side-pane relative flex h-full shrink-0 border-l border-dm-border bg-dm-panel"
      style={{
        width: collapsed ? 40 : `min(${expandedWidth}, ${metrics.max}px)`,
      }}
    >
      {!collapsed && (
        <div
          role="separator"
          tabIndex={0}
          aria-label={t("调整侧栏宽度")}
          aria-orientation="vertical"
          aria-controls={contentId}
          aria-valuemin={minWidth}
          aria-valuemax={metrics.max}
          aria-valuenow={metrics.width}
          className="dm-side-pane-resize group absolute inset-y-0 -left-1 z-30 w-2 cursor-col-resize touch-none focus-visible:outline-none"
          onPointerDown={(event) => {
            if (event.button !== 0 || !metrics.desktop) return;
            event.preventDefault();
            event.currentTarget.focus();
            event.currentTarget.setPointerCapture(event.pointerId);
            dragRef.current = {
              x: event.clientX,
              width: paneRef.current?.getBoundingClientRect().width ?? metrics.width,
              previous: width,
            };
          }}
          onPointerMove={(event) => {
            const drag = dragRef.current;
            if (drag) setWidth(clampWidth(drag.width + drag.x - event.clientX));
          }}
          onPointerUp={(event) => {
            dragRef.current = null;
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
          }}
          onPointerCancel={() => {
            if (dragRef.current) setWidth(dragRef.current.previous);
            dragRef.current = null;
          }}
          onLostPointerCapture={() => { dragRef.current = null; }}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 40 : 16;
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
              event.preventDefault();
              event.stopPropagation();
              setWidth((previous) => clampWidth(event.key === "Home" ? minWidth
                : event.key === "End" ? metrics.max
                : (previous === null ? metrics.width : clampWidth(previous))
                  + (event.key === "ArrowLeft" ? step : -step)));
            } else if (event.key === "Escape" && dragRef.current) {
              setWidth(dragRef.current.previous);
              dragRef.current = null;
              event.stopPropagation();
            }
          }}
        >
          <span className="absolute inset-y-0 left-[3px] w-0.5 bg-transparent transition-colors group-hover:bg-dm-accent group-focus-visible:bg-dm-accent group-active:bg-dm-accent" />
        </div>
      )}
      {collapsed && (
        <div className="flex w-10 shrink-0 justify-center pt-4">
          {toggleButton}
        </div>
      )}
      <div
        id={contentId}
        className="dm-side-pane-content flex min-h-0 min-w-0 flex-1 flex-col"
        style={collapsed ? { display: "none" } : undefined}
      >
        {children(collapsible ? toggleButton : null)}
      </div>
    </aside>
  );
}
