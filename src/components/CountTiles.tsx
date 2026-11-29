"use client";

import { cn } from "@/lib/cn";

interface CountTilesProps {
  activeBeat: number;
  segmentNumber: number | null;
  phase: number;
  active: boolean;
  isPlaying: boolean;
  musicStarted: boolean;
  secondsPerBeat: number;
  orientation: "horizontal" | "vertical";
}

const TILE_COUNT = 4;
const FLASH_DURATION_SECONDS = 0.22;

export function CountTiles({
  activeBeat,
  segmentNumber,
  phase,
  active,
  isPlaying,
  musicStarted,
  secondsPerBeat,
  orientation,
}: CountTilesProps) {
  const isSecondHalf = activeBeat >= 4;
  const activeTile = active && activeBeat >= 0
    ? activeBeat % TILE_COUNT
    : -1;
  const elapsedInBeat = phase * secondsPerBeat;
  const isFlashing = isPlaying && elapsedInBeat <= FLASH_DURATION_SECONDS;
  const labels = isSecondHalf
    ? ["5", "6", "7", "8"]
    : [String(segmentNumber ?? 1), "2", "3", "4"];

  return (
    <div
      className={cn(
        "flex min-h-0 min-w-0 flex-1 gap-2.5",
        orientation === "vertical" ? "flex-col" : "flex-row",
      )}
    >
      {Array.from({ length: TILE_COUNT }).map((_, index) => {
        const isStrong = !isSecondHalf && index === 0;
        const isActive = isFlashing && index === activeTile;

        return (
          <div
            key={index}
            className={cn(
              "dm-beat-tile relative flex min-h-10 min-w-10 flex-1 items-center justify-center border font-extrabold tracking-[-0.035em] tabular-nums transition-[filter] duration-75",
              orientation === "vertical"
                ? "text-[clamp(28px,4vw,58px)]"
                : "text-[clamp(24px,3vw,44px)]",
              !musicStarted && !isActive && isStrong && "dm-beat-preroll-strong",
              !musicStarted && !isActive && !isStrong && "dm-beat-preroll",
              !musicStarted && isActive && "dm-beat-preroll-active",
              musicStarted && isStrong && !isActive && "dm-beat-strong-idle",
              musicStarted && !isStrong && !isActive && "dm-beat-idle",
              musicStarted && isStrong && isActive && "dm-beat-strong-active",
              musicStarted && !isStrong && isActive && "dm-beat-active",
            )}
          >
            <span
              className={cn(
                "transition-colors duration-75",
                !musicStarted
                 ? isActive
                   ? "dm-beat-number-active"
                   : isStrong
                     ? "dm-beat-number-strong"
                     : "dm-beat-number-idle"
                  : isActive
                    ? "dm-beat-number-active"
                    : isStrong
                      ? "dm-beat-number-strong"
                      : "dm-beat-number-idle",
              )}
            >
              {labels[index]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
