"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

interface InspectorCardProps {
  title: string;
  selected: boolean;
  onSelect: () => void;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  actions?: ReactNode;
  children: ReactNode;
}

export function InspectorCard({ title, selected, onSelect, expanded, onExpandedChange, actions, children }: InspectorCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const contentId = useId();
  const collapsible = onExpandedChange != null;

  useEffect(() => {
    if (!selected) return;
    const card = cardRef.current;
    const list = card?.closest<HTMLElement>("[data-inspector-list]");
    if (!card || !list) return;
    const bounds = card.getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    const top = bounds.top - viewport.top;
    const bottom = bounds.bottom - viewport.bottom;
    if (top < 0 || bottom > 0) {
      list.scrollTop += top < 0 || bounds.height > list.clientHeight ? top - 12 : bottom + 12;
    }
  }, [selected]);

  return (
    <section
      ref={cardRef}
      aria-label={title}
      aria-current={selected ? "true" : undefined}
      data-inspector-card
      data-selected={selected}
      onFocusCapture={onSelect}
      className={cn(
        "rounded-dm-card border p-4 transition-colors",
        selected ? "border-dm-accent bg-dm-selected" : "border-dm-border bg-dm-card",
      )}
    >
      <div className="flex min-h-8 items-center gap-2">
        <button
          type="button"
          aria-pressed={selected}
          aria-expanded={collapsible ? expanded : undefined}
          aria-controls={collapsible ? contentId : undefined}
          onClick={() => {
            onSelect();
            onExpandedChange?.(!expanded);
          }}
          className="flex min-h-8 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 text-left text-dm-item text-dm-primary"
        >
          <span className="min-w-0 flex-1 truncate" title={title}>{title}</span>
          {collapsible && <ChevronRight aria-hidden="true" className={cn("h-4 w-4 shrink-0 text-dm-secondary", expanded && "rotate-90")} />}
        </button>
        {actions}
      </div>
      <div id={contentId} hidden={collapsible && !expanded} className="space-y-4 pt-3">
        {children}
      </div>
    </section>
  );
}
