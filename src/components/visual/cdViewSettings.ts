export const CD_VIEW_CONTROLS = [
  { key: "angleStep", label: "Arc step", group: "Arc and spacing", defaultValue: 29, min: 10, max: 44, step: 1, unit: "°" },
  { key: "spacing", label: "Horizontal spacing", group: "Arc and spacing", defaultValue: 159, min: 80, max: 280, step: 1, unit: "%" },
  { key: "slope", label: "Diagonal rise", group: "Arc and spacing", defaultValue: 50, min: -120, max: 120, step: 1, unit: "%" },
  { key: "curvature", label: "Concave depth", group: "Arc and spacing", defaultValue: 79, min: 0, max: 220, step: 1, unit: "%" },
  { key: "depth", label: "Depth spacing", group: "Arc and spacing", defaultValue: 500, min: 0, max: 500, step: 10, unit: "px" },
  { key: "tiltX", label: "X tilt", group: "Angles", defaultValue: 19, min: -70, max: 70, step: 1, unit: "°" },
  { key: "tiltXStep", label: "X tilt per neighbor", group: "Angles", defaultValue: -5, min: -20, max: 20, step: 1, unit: "°" },
  { key: "tiltY", label: "Y tilt", group: "Angles", defaultValue: -22, min: -70, max: 70, step: 1, unit: "°" },
  { key: "tiltYStep", label: "Y tilt per neighbor", group: "Angles", defaultValue: 6, min: -20, max: 20, step: 1, unit: "°" },
  { key: "rotation", label: "Rotation", group: "Angles", defaultValue: -10, min: -90, max: 90, step: 1, unit: "°" },
  { key: "rotationStep", label: "Rotation per neighbor", group: "Angles", defaultValue: 8, min: -45, max: 45, step: 1, unit: "°" },
  { key: "perspective", label: "Perspective distance", group: "Size and position", defaultValue: 800, min: 600, max: 2400, step: 10, unit: "px" },
  { key: "scale", label: "Disc scale", group: "Size and position", defaultValue: 1, min: .65, max: 1.4, step: .01, unit: "×" },
  { key: "centerX", label: "Horizontal position", group: "Size and position", defaultValue: 54, min: 20, max: 80, step: 1, unit: "%" },
  { key: "centerY", label: "Vertical position", group: "Size and position", defaultValue: 54, min: 25, max: 80, step: 1, unit: "%" },
] as const;

export type CDViewSettingKey = typeof CD_VIEW_CONTROLS[number]["key"];
export type CDViewSettings = Record<CDViewSettingKey, number>;

export const DEFAULT_CD_VIEW_SETTINGS: Readonly<CDViewSettings> = Object.freeze(
  Object.fromEntries(CD_VIEW_CONTROLS.map((control) => [control.key, control.defaultValue])) as CDViewSettings,
);

export function normalizeCDViewSettings(value: unknown): CDViewSettings {
  const source = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return Object.fromEntries(CD_VIEW_CONTROLS.map((control) => {
    const supplied = source[control.key];
    const numeric = typeof supplied === "number" && Number.isFinite(supplied) ? supplied : control.defaultValue;
    const bounded = Math.max(control.min, Math.min(control.max, numeric));
    const snapped = control.min + Math.round((bounded - control.min) / control.step) * control.step;
    return [control.key, Number(snapped.toFixed(2))];
  })) as CDViewSettings;
}
