"use client";

import { cn } from "@/lib/cn";
import type { CSSProperties } from "react";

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
  const glowDuration = Math.min(0.65, secondsPerBeat * 0.9);
  const glowStyle: CSSProperties & { "--dm-count-glow-duration": string } = {
    "--dm-count-glow-duration": `${glowDuration}s`,
  };
  const labels = isSecondHalf
    ? ["5", "6", "7", "8"]
    : [String(segmentNumber ?? 1), "2", "3", "4"];

  return (
    <div
      className={cn(
        "flex min-h-0 min-w-0 flex-1 gap-2",
        orientation === "vertical" ? "flex-col" : "flex-row",
      )}
    >
      {Array.from({ length: TILE_COUNT }).map((_, index) => {
        const isStrong = !isSecondHalf && index === 0;
        const isActive = isFlashing && index === activeTile;
        const isGlowing =
          musicStarted && isStrong && index === activeTile &&
          isPlaying && elapsedInBeat < glowDuration;

        return (
          <div
            key={index}
            style={isGlowing ? glowStyle : undefined}
            className={cn(
              "relative flex min-h-10 min-w-10 flex-1 items-center justify-center rounded-[14px] border font-extrabold tracking-[-0.035em] tabular-nums transition-[filter] duration-75",
              orientation === "vertical"
                ? "text-[clamp(28px,4vw,58px)]"
                : "text-[clamp(24px,3vw,44px)]",
              !musicStarted && !isActive && isStrong && "border-neutral-500 bg-neutral-600/25",
              !musicStarted && !isActive && !isStrong && "border-neutral-700 bg-neutral-800/80",
              !musicStarted && isActive && "border-transparent bg-gradient-to-br from-neutral-500 to-neutral-700 text-white shadow-[0_0_34px_rgba(163,163,163,0.55),0_0_70px_rgba(82,82,91,0.3)]",
              musicStarted && isStrong && !isActive && "border-dm-accent/50 bg-dm-toggle",
              musicStarted && !isStrong && !isActive && "border-dm-border bg-dm-card",
              musicStarted && isActive && !isStrong && "border-dm-accent bg-[linear-gradient(145deg,#F2EDF8,#D3B5F1)] text-dm-on-accent shadow-[0_8px_30px_#B98AE02E]",
              musicStarted && isActive && isStrong && "border-dm-accent bg-[linear-gradient(169.413126440221deg,#DDC0FF_19.159%,#8059A7_100.49%)] text-white shadow-[0_8px_30px_#B98AE02E]",
              isGlowing && "dm-count-downbeat",
            )}
          >
            <span
              className={cn(
                "transition-colors duration-75",
                !musicStarted
                 ? isActive
                   ? "text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.35)]"
                   : isStrong
                     ? "text-neutral-400"
                     : "text-neutral-500"
                  : isActive
                    ? isStrong ? "text-white" : "text-dm-on-accent"
                    : isStrong
                      ? "text-dm-accent"
                      : "text-[#89709F]",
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
