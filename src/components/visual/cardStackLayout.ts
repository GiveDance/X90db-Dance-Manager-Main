export const CARD_STACK_SPACING = .32;

export function cardStackOffset(offset: number): number {
  const depth = Math.abs(offset);
  return Math.sign(offset) * (depth <= 1 ? depth : 1 + (depth - 1) * .55);
}

export function cardStackTilt(offset: number): number {
  const depth = Math.abs(offset);
  return Math.sign(offset) * (depth <= 1 ? depth * 54 : 54 + (depth - 1) * 7);
}

export function cardStackScale(width: number, offset: number): number {
  const depth = Math.abs(offset);
  const visualWidth = Math.max(.5, 1 - depth * .12);
  const tilt = Math.abs(cardStackTilt(offset)) * Math.PI / 180;
  const cardWidth = Number.isFinite(width) ? Math.max(0, width) : 0;
  return visualWidth * (660 + depth * 72) / (660 + visualWidth * cardWidth * .375 * Math.sin(tilt));
}

export function fitCardStackWidth(availableWidth: number, availableHeight: number): number {
  if (!Number.isFinite(availableWidth) || !Number.isFinite(availableHeight) || availableWidth <= 24 || availableHeight <= 24) return 0;
  const horizontalLimit = availableWidth / 2 - 12;
  const verticalLimit = availableHeight / 2;
  const perspective = 660;

  const fits = (width: number) => {
    const height = width * .75;
    const outerCardPeek = Math.min(48, availableHeight * .07, width * .06);
    if (height / 2 > verticalLimit - 12) return false;
    for (let offset = -2; offset <= 2; offset += .25) {
      const depth = Math.abs(offset);
      const tilt = cardStackTilt(offset) * Math.PI / 180;
      const scale = cardStackScale(width, offset);
      for (const edge of [-1, 1]) {
        const localY = edge * height / 2 * scale;
        const depthPosition = -depth * 72 + localY * Math.sin(tilt);
        if (depthPosition >= perspective) return false;
        const projection = perspective / (perspective - depthPosition);
        const projectedX = width / 2 * scale * projection;
        const projectedY = (cardStackOffset(offset) * height * CARD_STACK_SPACING + localY * Math.cos(tilt)) * projection;
        if (projectedX > horizontalLimit) return false;
        if (depth === 1 && Math.abs(projectedY) > verticalLimit - outerCardPeek) return false;
      }
    }
    return true;
  };

  let lower = 0;
  let upper = Math.min(availableWidth, availableHeight / .75);
  for (let iteration = 0; iteration < 18; iteration += 1) {
    const candidate = (lower + upper) / 2;
    if (fits(candidate)) lower = candidate;
    else upper = candidate;
  }
  return Math.floor(lower);
}
