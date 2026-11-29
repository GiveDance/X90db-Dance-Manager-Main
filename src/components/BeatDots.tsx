"use client";

import { cn } from "@/lib/cn";
import { BEATS_PER_SEGMENT } from "@/lib/segments";

interface BeatDotsProps {
  activeBeat: number;
  segmentNumber: number | null;
  musicStarted: boolean;
  orientation: "horizontal" | "vertical";
}

export function BeatDots({
  activeBeat,
  segmentNumber,
  musicStarted,
  orientation,
}: BeatDotsProps) {
  return (
    <div
      className={cn(
        "flex min-h-0 min-w-0 flex-1 items-center justify-center gap-2",
        orientation === "vertical" ? "flex-col" : "flex-row",
      )}
    >
      {Array.from({ length: BEATS_PER_SEGMENT }).map((_, index) => {
        const isActive = index === activeBeat;
        const isStrong = index === 0;
        const label = isStrong && segmentNumber != null
          ? segmentNumber
          : index + 1;

        return (
          <div
            key={index}
            className={cn(
              "flex shrink-0 items-center justify-center gap-1.5",
              orientation === "vertical" ? "flex-row" : "flex-col",
            )}
          >
            <span
              className={cn(
                "dm-beat-dot flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-100",
                !musicStarted && !isActive && isStrong && "dm-beat-preroll-strong",
                !musicStarted && !isActive && !isStrong && "dm-beat-preroll",
                !musicStarted && isActive && "scale-110 dm-beat-preroll-active",
                musicStarted && isStrong && !isActive && "dm-beat-strong-idle",
                musicStarted && !isStrong && !isActive && "dm-beat-idle",
                musicStarted && isStrong && isActive && "scale-110 dm-beat-strong-active",
                musicStarted && !isStrong && isActive && "scale-110 dm-beat-active",
              )}
            />
            <span
              className={cn(
                "text-[11px] font-semibold tabular-nums transition-colors",
                !musicStarted
                  ? isActive
                    ? "dm-dot-label-active"
                    : isStrong
                      ? "dm-dot-label-strong"
                      : "dm-dot-label-idle"
                  : isStrong
                    ? isActive
                      ? "dm-dot-label-active"
                      : "dm-dot-label-strong"
                    : isActive
                      ? "dm-dot-label-active"
                      : "dm-dot-label-idle",
              )}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
