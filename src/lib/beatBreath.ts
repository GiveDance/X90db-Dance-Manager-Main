export function beatBreathAppearance(
  phase: number,
  isDownbeat: boolean,
  musicStarted: boolean,
) {
  const progress = Math.max(0, Math.min(1, phase));
  const emphasized = musicStarted && isDownbeat;
  const attackProgress = Math.min(1, progress / 0.16);
  const attack = attackProgress * attackProgress * (3 - 2 * attackProgress);
  const intensity = emphasized
    ? progress < 0.16
      ? attack
      : (1 + Math.cos(Math.PI * (progress - 0.16) / 0.84)) / 2
    : (1 + Math.cos(Math.PI * progress)) / 2;
  return {
    color: musicStarted ? emphasized ? "166,113,218" : "211,181,241" : "163,163,163",
    stops: [
      { offset: 0, color: musicStarted ? "#FFF4FF" : "#E5E5E5", opacity: 1 },
      { offset: 0.18, color: musicStarted ? "#F6D6FA" : "#D4D4D4", opacity: 1 },
      { offset: 0.4, color: musicStarted ? emphasized ? "#BE88E9" : "#D3B5F1" : "#A3A3A3", opacity: 0.95 },
      { offset: 0.65, color: musicStarted ? emphasized ? "#9752CD" : "#9274CC" : "#737373", opacity: emphasized ? 0.75 : 0.6 },
      { offset: 0.85, color: musicStarted ? emphasized ? "#6741A4" : "#6867B5" : "#525252", opacity: emphasized ? 0.2 : 0.12 },
      { offset: 1, color: musicStarted ? emphasized ? "#6741A4" : "#6867B5" : "#525252", opacity: 0 },
    ],
    scale: 1 + (emphasized ? 0.9 : 0.5) * intensity,
    opacity: emphasized ? 0.9 + 0.1 * intensity : 0.8 + 0.2 * intensity,
    rippleScale: (emphasized ? 2 : 1.55) + (emphasized ? 0.55 : 0.38) * (1 - (1 - progress) ** 3),
    rippleOpacity: isDownbeat ? (emphasized ? 0.75 * attack : 0.55) * (1 - progress) ** 2 : 0,
  };
}

export function drawBeatBreathGlow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  isDownbeat: boolean,
  musicStarted: boolean,
  reducedMotion: boolean,
  sizePercent = 100,
) {
  const appearance = beatBreathAppearance(phase, isDownbeat, musicStarted);
  const size = Math.min(160, width * 0.28);
  const unit = size / 100 * (sizePercent / 100);
  const cx = width / 2;
  const cy = height * 0.07 + size / 2;
  const radius = 38 * unit * (reducedMotion ? 1 : appearance.scale);
  const glow = (r: number, opacity: number) => {
    ctx.save();
    ctx.globalAlpha *= opacity;
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    for (const stop of appearance.stops) {
      const alpha = Math.round(stop.opacity * 255).toString(16).padStart(2, "0");
      gradient.addColorStop(stop.offset, `${stop.color}${alpha}`);
    }
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  ctx.save();
  ctx.globalAlpha = appearance.opacity;
  if (!reducedMotion && appearance.rippleOpacity > 0) {
    glow(38 * unit * appearance.rippleScale, appearance.rippleOpacity);
  }
  glow(radius, 1);
  ctx.restore();
}
