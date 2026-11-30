import source from "../data/examples/pink-venom.json" with { type: "json" };
import type { Marker, SavedDanceMeta } from "./types";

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
  };
}

export function withExampleProject(dances: SavedDanceMeta[]): SavedDanceMeta[] {
  return [getExampleProject(), ...dances.filter((dance) => !isExampleProject(dance.id))];
}

export function createExampleCopy(): SavedDanceMeta {
  const id = crypto.randomUUID();
  const now = Date.now();
  return {
    ...structuredClone(metadata),
    id,
    name: `Pink Venom · Example copy ${id.slice(0, 8)}.mp4`,
    createdAt: now,
    updatedAt: now,
  };
}
