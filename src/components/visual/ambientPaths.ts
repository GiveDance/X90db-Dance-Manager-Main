export interface AmbientParticlePath {
  index: 0 | 1 | 2;
  progress: number;
  offset: number;
}

const LIBRARY_PATHS = [
  { baseline: .32, amplitude: .12, phase: -.6, clusters: [{ center: .16, spread: .055, weight: .5 }, { center: .52, spread: .09, weight: .2 }, { center: .83, spread: .04, weight: .3 }] },
  { baseline: .62, amplitude: .13, phase: 1.2, clusters: [{ center: .25, spread: .04, weight: .2 }, { center: .64, spread: .075, weight: .55 }, { center: .9, spread: .05, weight: .25 }] },
  { baseline: .46, amplitude: .16, phase: 3, clusters: [{ center: .08, spread: .04, weight: .3 }, { center: .45, spread: .055, weight: .5 }, { center: .76, spread: .085, weight: .2 }] },
] as const;

function samplePathProgress(index: AmbientParticlePath["index"], random: () => number) {
  if (random() < .25) return random();
  const choice = random();
  const clusters = LIBRARY_PATHS[index].clusters;
  let cumulative = 0;
  const cluster = clusters.find((candidate) => {
    cumulative += candidate.weight;
    return choice < cumulative;
  }) ?? clusters[clusters.length - 1];
  const radius = Math.sqrt(-2 * Math.log(Math.max(Number.EPSILON, random())));
  const deviation = radius * Math.cos(Math.PI * 2 * random());
  const progress = cluster.center + deviation * cluster.spread;
  return ((progress % 1) + 1) % 1;
}

export function createLibraryParticlePath(random: () => number = Math.random): AmbientParticlePath | undefined {
  const choice = random();
  if (choice >= .85) return undefined;
  const weighted = choice / .85;
  const index = weighted < .5 ? 0 : weighted < .8 ? 1 : 2;
  return {
    index,
    progress: samplePathProgress(index, random),
    offset: (random() + random() - 1) * .025,
  };
}

export function sampleAmbientParticlePath(path: AmbientParticlePath, width: number, height: number) {
  const shape = LIBRARY_PATHS[path.index];
  const angle = path.progress * Math.PI * 2 + shape.phase;
  return {
    x: path.progress * width,
    y: (shape.baseline + shape.amplitude * Math.sin(angle) + path.offset) * height,
    slope: shape.amplitude * Math.PI * 2 * Math.cos(angle) * height / Math.max(1, width),
  };
}
