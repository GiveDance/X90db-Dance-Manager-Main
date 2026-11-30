export function charlotteHomeGlow(elapsed: number) {
  const beatPosition = elapsed / (60000 / 112);
  const beat = Math.floor(beatPosition) % 4;
  const phase = beatPosition % 1;
  const strength = beat === 0 ? 1 : beat === 2 ? .8 : .62;
  const envelope = phase < .09
    ? (1 - Math.cos(phase / .09 * Math.PI)) / 2
    : Math.exp(-5 * (phase - .09) / .91);
  const pulse = envelope * strength;
  return { scale: .88 + .42 * pulse, opacity: .78 + .22 * pulse };
}

export function charlotteCardPosition(elapsed: number, index: number, angleDegrees: number, baseTilt: number, width: number, height: number) {
  const mobile = width <= 650;
  const angle = angleDegrees * Math.PI / 180 + elapsed * .000055;
  return {
    x: Math.cos(angle) * width * (mobile ? .53 : .415),
    y: Math.sin(angle) * height * (mobile ? .4 : .44) + Math.sin(elapsed * .00065 + index * 1.7) * 6,
    tilt: baseTilt + Math.sin(angle) * 6,
  };
}
