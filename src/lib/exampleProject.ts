import source from "../data/examples/pink-venom.json" with { type: "json" };
import composition from "../data/examples/pink-venom-composition.json" with { type: "json" };
import type { Marker, PerformingClip, SavedDanceMeta } from "./types";

export const EXAMPLE_PROJECT_ID = "example-pink-venom";
export const EXAMPLE_VIDEO_PATH = "./examples/pink-venom.mp4";

function readExampleMetadata(): SavedDanceMeta {
  const { analysisEngine, formationAudiencePosition } = source.meta;
  if (
    analysisEngine !== "madmom" && analysisEngine !== "essentia" &&
    analysisEngine !== "web-audio" && analysisEngine !== "manual"
  ) {
    throw new Error("The bundled example has an invalid analysis engine.");
  }
  if (
    formationAudiencePosition !== "top" && formationAudiencePosition !== "bottom" &&
    formationAudiencePosition !== "left" && formationAudiencePosition !== "right"
  ) {
    throw new Error("The bundled example has an invalid audience position.");
  }
  const markers = source.meta.markers.map((marker): Marker => {
    const { color } = marker;
    if (
      color !== "yellow" && color !== "white" && color !== "pink" &&
      color !== "blue" && color !== "green"
    ) {
      throw new Error("The bundled example has an invalid marker color.");
    }
    return { ...marker, color };
  });
  return { ...source.meta, analysisEngine, formationAudiencePosition, markers };
}

const metadata = readExampleMetadata();

export function isExampleProject(id: string | undefined): boolean {
  return id === EXAMPLE_PROJECT_ID;
}

export function getExampleProject(): SavedDanceMeta {
  return {
    ...structuredClone(metadata),
    id: EXAMPLE_PROJECT_ID,
    name: "Pink Venom · Example.mp4",
    compositionPreset: "pink-venom",
  };
}

export function withExampleProject(dances: SavedDanceMeta[]): SavedDanceMeta[] {
  return [getExampleProject(), ...dances.filter((dance) => !isExampleProject(dance.id))];
}

export function createExampleCopy(existingProjects: SavedDanceMeta[] = []): SavedDanceMeta {
  const id = crypto.randomUUID();
  const now = Date.now();
  const latestNumber = existingProjects.reduce((latest, project) => {
    const match = project.name.replace(/\.[^.]+$/, "").match(/^(?:Pink Venom · Example )?copy\s*(\d+)$/i);
    const number = match ? Number(match[1]) : 0;
    return Number.isSafeInteger(number) ? Math.max(latest, number) : latest;
  }, 0);
  return {
    ...structuredClone(metadata),
    id,
    name: `Pink Venom · Example copy ${latestNumber + 1}.mp4`,
    createdAt: now,
    updatedAt: now,
    compositionPreset: "pink-venom",
  };
}

export function createExampleComposition(meta: SavedDanceMeta): PerformingClip[] | undefined {
  if (!isExampleProject(meta.id) && meta.compositionPreset !== "pink-venom") return undefined;
  return composition.clips.map(({ template, name, start, end }) => {
    if (template !== "street" && template !== "minimal" && template !== "pulse" && template !== "constellation") {
      throw new Error("The example composition contains an unknown generated template.");
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > meta.duration) {
      throw new Error("The example composition exceeds its source video.");
    }
    return {
      id: crypto.randomUUID(),
      name,
      kind: "generated",
      generatedTemplate: template,
      placed: true,
      sourceDuration: meta.duration,
      sourceIn: start,
      timelineStart: start,
      timelineDuration: end - start,
      playbackRate: 1,
    };
  });
}
