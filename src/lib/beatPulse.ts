export function beatPulseAppearance(
  phase: number,
  isDownbeat: boolean,
  musicStarted: boolean,
) {
  const decay = Math.max(0, 1 - phase);
  const peakAlpha = musicStarted
    ? isDownbeat ? 0.95 : 0.55
    : isDownbeat ? 0.65 : 0.42;
  return {
    color: musicStarted
      ? isDownbeat ? "166,113,218" : "211,181,241"
      : "115,115,115",
    alpha: peakAlpha * decay * decay,
    blur: musicStarted && isDownbeat ? 160 : isDownbeat ? 120 : 85,
    spread: musicStarted && isDownbeat ? 48 : isDownbeat ? 34 : 18,
    edgeFraction: musicStarted && isDownbeat ? 0.24 : isDownbeat ? 0.18 : 0.12,
  };
}
