"use client";

import { useState } from "react";
import {
  ChevronDown,
  Eye,
  Grid2X2,
  Sparkles,
} from "lucide-react";
import {
  BEAT_POINT_SHAPES,
  CORNER_SIGNAL_SHAPES,
  PERFORMER_SIGNAL_THEMES,
} from "@/lib/performerSignal";
import type {
  PerformingStageSettings,
  StageSignalPosition,
} from "@/lib/types";
import { Toggle } from "./Toggle";
import { useLanguage } from "@/i18n/LanguageProvider";

interface OverlayInspectorProps {
  settings: PerformingStageSettings;
  onChange: (patch: Partial<PerformingStageSettings>) => void;
}

const POSITIONS: Array<{ id: StageSignalPosition; label: string }> = [
  { id: "top", label: "顶部" },
  { id: "bottom", label: "底部" },
  { id: "left", label: "左侧" },
  { id: "right", label: "右侧" },
];

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { translateText } = useLanguage();
  return (
    <label className="block">
      <span className="mb-1 block text-dm-body text-dm-secondary">
        {translateText(label)}
      </span>
      <span className="dm-field flex h-9 items-center gap-2 rounded-dm-input border border-dm-border bg-dm-card px-2">
        <input
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"}
          onChange={(event) => onChange(event.target.value)}
          className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
        />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent font-mono text-dm-body uppercase text-dm-primary outline-none"
        />
      </span>
    </label>
  );
}

function ThemePicker({
  value,
  beatColor,
  accentColor,
  onPresetChange,
  onBeatColorChange,
  onAccentColorChange,
}: {
  value: PerformingStageSettings["cornerSignalTheme"];
  beatColor: string;
  accentColor: string;
  onPresetChange: (
    value: PerformingStageSettings["cornerSignalTheme"],
    beatColor: string,
    accentColor: string,
  ) => void;
  onBeatColorChange: (value: string) => void;
  onAccentColorChange: (value: string) => void;
}) {
  const { t, translateText } = useLanguage();
  const rgbToHex = (rgb: [number, number, number]) =>
    `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
  return (
    <div>
      <p className="mb-1.5 text-dm-body text-dm-secondary">{t("配色")}</p>
      <div className="grid grid-cols-2 gap-1">
        {PERFORMER_SIGNAL_THEMES.map((theme) => (
          (() => {
            const themeBeat = rgbToHex(theme.beat);
            const themeAccent = rgbToHex(theme.down);
            const selected =
              value === theme.id &&
              beatColor.toLowerCase() === themeBeat &&
              accentColor.toLowerCase() === themeAccent;
            return (
              <button
                type="button"
                key={theme.id}
                onClick={() =>
                  onPresetChange(theme.id, themeBeat, themeAccent)
                }
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-dm-body transition-colors ${
                  selected
                    ? "bg-dm-accent text-dm-on-accent"
                    : "text-dm-secondary hover:bg-dm-hover hover:text-dm-primary"
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-dm-border"
                  style={{
                    background: `linear-gradient(135deg, rgb(${theme.beat.join(",")}) 50%, rgb(${theme.down.join(",")}) 50%)`,
                  }}
                />
                {translateText(theme.label)}
              </button>
            );
          })()
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <ColorField
          label={t("轻拍色")}
          value={beatColor}
          onChange={onBeatColorChange}
        />
        <ColorField
          label={t("重拍色")}
          value={accentColor}
          onChange={onAccentColorChange}
        />
      </div>
    </div>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}) {
  const { translateText } = useLanguage();
  return (
    <label className="block">
      <span className="flex justify-between text-dm-body text-dm-secondary">
        {translateText(label)}
        <span className="tabular-nums text-dm-primary">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-dm-accent"
      />
    </label>
  );
}

function PositionPicker({
  value,
  onChange,
}: {
  value: StageSignalPosition[];
  onChange: (value: StageSignalPosition[]) => void;
}) {
  const { t, translateText } = useLanguage();
  return (
    <div>
      <p className="mb-1.5 text-dm-body text-dm-secondary">{t("位置 · 可多选")}</p>
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-black/25 p-1">
        {POSITIONS.map((position) => {
          const active = value.includes(position.id);
          return (
            <button
              type="button"
              key={position.id}
              aria-pressed={active}
              onClick={() =>
                onChange(
                  active
                    ? value.filter((item) => item !== position.id)
                    : [...value, position.id],
                )
              }
              className={`rounded-md px-1 py-1.5 text-dm-body font-medium transition-colors ${
                active
                  ? "bg-dm-accent text-dm-on-accent"
                  : "text-dm-secondary hover:bg-dm-hover hover:text-dm-primary"
              }`}
            >
              {translateText(position.label)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SignalCard({
  title,
  description,
  enabled,
  icon,
  expanded,
  order,
  onExpandedChange,
  onEnabledChange,
  children,
}: {
  title: string;
  description: string;
  enabled: boolean;
  icon: React.ReactNode;
  expanded: boolean;
  order: string;
  onExpandedChange: (expanded: boolean) => void;
  onEnabledChange: (enabled: boolean) => void;
  children: React.ReactNode;
}) {
  const { language, translateText } = useLanguage();
  const localizedTitle = translateText(title);
  return (
    <section
      className={`${order} overflow-hidden rounded-dm-card border transition-colors ${
        enabled ? "border-dm-accent/25" : "border-dm-border"
      }`}
    >
      <div
        className={`flex items-center gap-3 px-3 py-2.5 ${
          enabled ? "bg-dm-toggle" : "bg-dm-control"
        }`}
      >
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => onExpandedChange(!expanded)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-dm-control text-dm-accent">
            {icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-dm-item text-dm-primary">
              {localizedTitle}
            </span>
            <span className="block text-dm-body leading-[22px] text-dm-secondary">
              {translateText(description)}
            </span>
          </span>
        </button>
        <button
          type="button"
          aria-label={
            language === "en"
              ? `${expanded ? "Collapse" : "Expand"} ${localizedTitle}`
              : `${expanded ? "收起" : "展开"}${title}`
          }
          aria-expanded={expanded}
          onClick={() => onExpandedChange(!expanded)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-dm-secondary transition-colors hover:bg-dm-hover hover:text-dm-primary"
        >
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>
        <Toggle
          checked={enabled}
          onChange={onEnabledChange}
          label={localizedTitle}
          accent="violet"
        />
      </div>
      {expanded && (
        <div
          className={`space-y-4 bg-black/25 p-3 ${
            enabled ? "" : "pointer-events-none opacity-35"
          }`}
        >
          {children}
        </div>
      )}
    </section>
  );
}

export function OverlayInspector({
  settings,
  onChange,
}: OverlayInspectorProps) {
  const { language, t, translateText } = useLanguage();
  const [beatPointsExpanded, setBeatPointsExpanded] = useState(true);
  const [cornerExpanded, setCornerExpanded] = useState(false);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-0">
      <div className="pl-2">
        <p className="text-dm-item text-dm-primary">{t("节拍信号")}</p>
      </div>

      <section className="mt-3">
        <div className="pl-2">
          <p className="text-dm-title text-dm-primary">{t("节拍设定")}</p>
        </div>
        <div className="mt-2 rounded-dm-card border border-dm-border bg-dm-control p-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-dm-body font-medium text-dm-primary">{t("次重拍")}</p>
              <p className="mt-0.5 text-dm-body text-dm-secondary">
                {t("选择使用重拍色的拍点")}
              </p>
            </div>
            <span className="shrink-0 rounded bg-dm-toggle px-1.5 py-0.5 text-dm-body tabular-nums text-dm-accent">
              {settings.secondaryAccentCount === 0
                ? language === "en"
                  ? t("关")
                  : t("关闭")
                : `${settings.secondaryAccentCount}/8`}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-4 rounded-lg border border-dm-border bg-black/40 p-1">
            {[0, 2, 3, 4, 5, 6, 7, 8].map((count) => (
              <button
                type="button"
                key={count}
                onClick={() => onChange({ secondaryAccentCount: count })}
                className={`rounded-md px-1 py-1.5 text-dm-body transition-colors ${
                  settings.secondaryAccentCount === count
                    ? "bg-dm-toggle text-dm-accent"
                    : "text-dm-secondary hover:text-dm-primary"
                }`}
              >
                {count === 0 ? t("关") : count}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-4">
        <div className="pl-2">
          <p className="text-dm-title text-dm-primary">{t("信号视觉")}</p>
        </div>
        <div className="mt-2 flex flex-col gap-2">
          <SignalCard
          title={t("四角闪烁")}
          description={t("在四角随每拍闪烁")}
          enabled={settings.cornerSignalEnabled}
          icon={<Sparkles className="h-4 w-4" />}
          expanded={cornerExpanded}
          order="order-2"
          onExpandedChange={setCornerExpanded}
          onEnabledChange={(cornerSignalEnabled) =>
            onChange({ cornerSignalEnabled })
          }
        >
          <div>
            <p className="mb-1.5 text-dm-body text-dm-secondary">{t("样式")}</p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/25 p-1">
              {CORNER_SIGNAL_SHAPES.map((shape) => (
                <button
                  type="button"
                  key={shape.id}
                  onClick={() => onChange({ cornerSignalShape: shape.id })}
                  className={`rounded-md px-2 py-1.5 text-dm-body font-medium transition-colors ${
                    settings.cornerSignalShape === shape.id
                      ? "bg-dm-accent text-dm-on-accent"
                      : "text-dm-secondary hover:bg-dm-hover hover:text-dm-primary"
                  }`}
                >
                  {translateText(shape.label)}
                </button>
              ))}
            </div>
          </div>
          <ThemePicker
            value={settings.cornerSignalTheme}
            beatColor={settings.cornerSignalBeatColor}
            accentColor={settings.cornerSignalAccentColor}
            onPresetChange={(
              cornerSignalTheme,
              cornerSignalBeatColor,
              cornerSignalAccentColor,
            ) =>
              onChange({
                cornerSignalTheme,
                cornerSignalBeatColor,
                cornerSignalAccentColor,
              })
            }
            onBeatColorChange={(cornerSignalBeatColor) =>
              onChange({ cornerSignalBeatColor })
            }
            onAccentColorChange={(cornerSignalAccentColor) =>
              onChange({ cornerSignalAccentColor })
            }
          />
          <RangeControl
            label={t("大小")}
            value={settings.cornerSignalSize}
            min={0.6}
            max={1.8}
            step={0.05}
            display={`${Math.round(settings.cornerSignalSize * 100)}%`}
            onChange={(cornerSignalSize) => onChange({ cornerSignalSize })}
          />
          <RangeControl
            label={t("透明度")}
            value={settings.cornerSignalOpacity}
            min={0.2}
            max={1}
            step={0.05}
            display={`${Math.round(settings.cornerSignalOpacity * 100)}%`}
            onChange={(cornerSignalOpacity) =>
              onChange({ cornerSignalOpacity })
            }
          />
          </SignalCard>

          <SignalCard
          title={t("拍点视觉")}
          description={t("显示当前八拍和计数位置")}
          enabled={settings.showBeatCode}
          icon={<Grid2X2 className="h-4 w-4" />}
          expanded={beatPointsExpanded}
          order="order-1"
          onExpandedChange={setBeatPointsExpanded}
          onEnabledChange={(showBeatCode) => onChange({ showBeatCode })}
        >
          <div>
            <p className="mb-1.5 text-dm-body text-dm-secondary">{t("样式")}</p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/25 p-1">
              {BEAT_POINT_SHAPES.map((shape) => (
                <button
                  type="button"
                  key={shape.id}
                  onClick={() => onChange({ beatPointShape: shape.id })}
                  className={`rounded-md px-1 py-1.5 text-dm-body font-medium transition-colors ${
                    settings.beatPointShape === shape.id
                      ? "bg-dm-accent text-dm-on-accent"
                      : "text-dm-secondary hover:bg-dm-hover hover:text-dm-primary"
                  }`}
                >
                  {translateText(shape.label)}
                </button>
              ))}
            </div>
          </div>
          <ThemePicker
            value={settings.beatPointTheme}
            beatColor={settings.beatPointBeatColor}
            accentColor={settings.beatPointAccentColor}
            onPresetChange={(
              beatPointTheme,
              beatPointBeatColor,
              beatPointAccentColor,
            ) =>
              onChange({
                beatPointTheme,
                beatPointBeatColor,
                beatPointAccentColor,
              })
            }
            onBeatColorChange={(beatPointBeatColor) =>
              onChange({ beatPointBeatColor })
            }
            onAccentColorChange={(beatPointAccentColor) =>
              onChange({ beatPointAccentColor })
            }
          />
          <PositionPicker
            value={settings.beatCodePositions}
            onChange={(beatCodePositions) => onChange({ beatCodePositions })}
          />
          <div>
            <p className="mb-1.5 text-dm-body text-dm-secondary">{t("排列")}</p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/25 p-1">
              {([1, 2] as const).map((rows) => (
                <button
                  type="button"
                  key={rows}
                  onClick={() => onChange({ beatPointRows: rows })}
                  className={`rounded-md px-2 py-1.5 text-dm-body font-medium transition-colors ${
                    settings.beatPointRows === rows
                      ? "bg-dm-accent text-dm-on-accent"
                      : "text-dm-secondary hover:bg-dm-hover hover:text-dm-primary"
                  }`}
                >
                  {rows === 1 ? t("单行") : t("双行")}
                </button>
              ))}
            </div>
          </div>
          <RangeControl
            label={t("大小")}
            value={settings.beatPointSize}
            min={0.6}
            max={1.8}
            step={0.05}
            display={`${Math.round(settings.beatPointSize * 100)}%`}
            onChange={(beatPointSize) => onChange({ beatPointSize })}
          />
          <RangeControl
            label={t("拍点间距")}
            value={settings.beatPointSpacing}
            min={0.5}
            max={1.5}
            step={0.05}
            display={`${Math.round(settings.beatPointSpacing * 100)}%`}
            onChange={(beatPointSpacing) => onChange({ beatPointSpacing })}
          />
          <RangeControl
            label={t("透明度")}
            value={settings.beatPointOpacity}
            min={0.2}
            max={1}
            step={0.05}
            display={`${Math.round(settings.beatPointOpacity * 100)}%`}
            onChange={(beatPointOpacity) => onChange({ beatPointOpacity })}
          />
          </SignalCard>

          {(settings.showBeatCode || settings.cornerSignalEnabled) && (
            <section
              className={`order-3 overflow-hidden rounded-dm-card border transition-colors ${
                settings.visualLeadEnabled
                  ? "border-dm-accent/25"
                  : "border-dm-border"
              }`}
            >
              <div
                className={`flex items-center gap-4 px-3 py-2.5 ${
              settings.visualLeadEnabled
                ? "bg-dm-toggle"
                : "bg-dm-control"
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-dm-control text-dm-accent">
                  <Eye className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-dm-body font-medium text-dm-primary">
                    {t("视觉预告")}
                  </span>
                  <span className="block text-dm-body leading-[22px] text-dm-secondary">
                    {t("显示开头预数拍")}
                  </span>
                </span>
                <Toggle
                  checked={settings.visualLeadEnabled}
                  onChange={(visualLeadEnabled) =>
                    onChange({ visualLeadEnabled })
                  }
                  label={t("视觉预告")}
                  accent="violet"
                />
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
