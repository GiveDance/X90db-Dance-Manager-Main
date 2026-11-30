"use client";

import { useId } from "react";
import type { BeatVizMode } from "@/lib/types";
import { beatPulseAppearance } from "@/lib/beatPulse";
import { beatBreathAppearance } from "@/lib/beatBreath";

interface BeatVisualizerProps {
  mode: Extract<BeatVizMode, "pulse" | "breath">;
  phase: number; // 当前拍内进度 0..1（0=刚踩拍）
  isDownbeat: boolean; // 是否八拍的第 1 拍
  active: boolean; // 当前是否落在某个八拍内
  musicStarted: boolean;
  size?: number;
}

/**
 * 节拍可视化（叠加在视频上，半透明）：
 * - pulse：全屏四边紫色脉冲，第 1 拍颜色更重、扩散更大。
 * - breath：顶部居中实心渐变光球，第 1 拍增加柔光扩散。
 */
export function BeatVisualizer({
  mode,
  phase,
  isDownbeat,
  active,
  musicStarted,
  size = 100,
}: BeatVisualizerProps) {
  const gradientId = useId();
  if (!active) return null;

  if (mode === "pulse") {
    const { color, alpha, blur, spread } = beatPulseAppearance(
      phase, isDownbeat, musicStarted,
    );
    return (
      <div
        className="pointer-events-none absolute inset-0"
        style={{ boxShadow: `inset 0 0 ${blur}px ${spread}px rgba(${color},${alpha})` }}
      />
    );
  }

  const { stops, scale, opacity, rippleScale, rippleOpacity } =
    beatBreathAppearance(phase, isDownbeat, musicStarted);

  return (
    <div className="pointer-events-none absolute left-1/2 top-[7%] aspect-square w-[min(160px,28%)] -translate-x-1/2" aria-hidden="true">
      <svg
        className="h-full w-full overflow-visible"
        viewBox="0 0 100 100"
        fill={`url(#${gradientId})`}
        style={{ opacity, transform: `scale(${size / 100})`, transformOrigin: "center" }}
      >
        <defs>
          <radialGradient id={gradientId}>
            {stops.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} stopOpacity={stop.opacity} />
            ))}
          </radialGradient>
        </defs>
        {isDownbeat && (
          <circle
            className="dm-breath-ripple"
            cx="50" cy="50" r="38"
            style={{
              transform: `scale(${rippleScale})`,
              transformOrigin: "50px 50px",
              opacity: rippleOpacity,
            }}
          />
        )}
        <circle
          className="dm-breath-orb"
          cx="50" cy="50" r="38"
          style={{ transform: `scale(${scale})`, transformOrigin: "50px 50px" }}
        />
      </svg>
    </div>
  );
}
