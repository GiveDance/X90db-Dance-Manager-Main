"use client";

import { BeatDots } from "./BeatDots";
import { CountTiles } from "./CountTiles";
import type {
  CountPointPosition,
  CountPointStyle,
} from "@/lib/types";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/i18n/LanguageProvider";

interface CountPointDockProps {
  style: CountPointStyle;
  position: CountPointPosition;
  activeBeat: number;
  segmentNumber: number | null;
  phase: number;
  active: boolean;
  isPlaying: boolean;
  musicStarted: boolean;
  preRoll: boolean;
  secondsPerBeat: number;
}

export function CountPointDock({
  style,
  position,
  activeBeat,
  segmentNumber,
  phase,
  active,
  isPlaying,
  musicStarted,
  preRoll,
  secondsPerBeat,
}: CountPointDockProps) {
  const { t } = useLanguage();
  const vertical = position === "left" || position === "right";
  const orientation = vertical ? "vertical" : "horizontal";

  return (
    <aside
      className={cn(
        "pointer-events-none relative flex shrink-0 bg-dm-toolbar",
        style === "tiles" ? "z-10 overflow-visible" : "overflow-hidden",
        vertical
          ? style === "dots"
            ? "h-full w-[76px] flex-col px-2 py-3"
            : "h-full w-[clamp(112px,16.666vw,280px)] flex-col p-3 sm:p-4"
          : "h-[clamp(76px,12vh,116px)] w-full flex-row px-4 py-3",
        position === "left" && "border-r border-dm-border",
        position === "right" && "border-l border-dm-border",
        position === "top" && "border-b border-dm-border",
        position === "bottom" && "border-t border-dm-border",
      )}
      aria-hidden="true"
    >
      {preRoll && (
        <span className="absolute left-2 top-1 z-10 text-dm-micro font-medium text-dm-secondary">
          {t("预拍")}
        </span>
      )}
      {style === "tiles" ? (
        <CountTiles
          activeBeat={activeBeat}
          segmentNumber={segmentNumber}
          phase={phase}
          active={active}
          isPlaying={isPlaying}
          musicStarted={musicStarted}
          secondsPerBeat={secondsPerBeat}
          orientation={orientation}
        />
      ) : (
        <BeatDots
          activeBeat={activeBeat}
          segmentNumber={segmentNumber}
          musicStarted={musicStarted}
          orientation={orientation}
        />
      )}
    </aside>
  );
}
