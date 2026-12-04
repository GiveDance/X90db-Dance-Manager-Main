import jennieMantraSource from "../data/examples/jennie-mantra.json" with { type: "json" };
import pinkVenomComposition from "../data/examples/pink-venom-composition.json" with { type: "json" };
import pinkVenomSource from "../data/examples/pink-venom.json" with { type: "json" };
import zhangYixingMianShaSource from "../data/examples/zhang-yixing-mian-sha.json" with { type: "json" };
import type { CompositionPreset, Marker, PerformingClip, SavedDanceMeta } from "./types";

export const EXAMPLE_PROJECT_IDS = [
  "example-pink-venom",
  "example-jennie-mantra",
  "example-zhang-yixing-mian-sha",
] as const;

export type ExampleProjectId = (typeof EXAMPLE_PROJECT_IDS)[number];

type ImportedExampleMetadata =
  | typeof pinkVenomSource.meta
  | typeof jennieMantraSource.meta
  | typeof zhangYixingMianShaSource.meta;

interface ExampleDefinition {
  id: ExampleProjectId;
  name: string;
  videoPath: string;
  metadata: SavedDanceMeta;
  compositionPreset?: CompositionPreset;
  allowLegacyGenericCopyName?: boolean;
}

function readExampleMetadata(meta: ImportedExampleMetadata): SavedDanceMeta {
  const { analysisEngine, formationAudiencePosition } = meta;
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
  const markers = meta.markers.map((marker): Marker => {
    const { color } = marker;
    if (
      color !== "yellow" && color !== "white" && color !== "pink" &&
      color !== "blue" && color !== "green"
    ) {
      throw new Error("The bundled example has an invalid marker color.");
    }
    return { ...marker, color };
  });
  return { ...meta, analysisEngine, formationAudiencePosition, markers };
}

const exampleDefinitions: Record<ExampleProjectId, ExampleDefinition> = {
  "example-pink-venom": {
    id: "example-pink-venom",
    name: "Pink Venom · Example.mp4",
    videoPath: "./examples/pink-venom.mp4",
    metadata: readExampleMetadata(pinkVenomSource.meta),
    compositionPreset: "pink-venom",
    allowLegacyGenericCopyName: true,
  },
  "example-jennie-mantra": {
    id: "example-jennie-mantra",
    name: "JENNIE “Mantra” · Example.mp4",
    videoPath: "./examples/jennie-mantra.mp4",
    metadata: readExampleMetadata(jennieMantraSource.meta),
  },
  "example-zhang-yixing-mian-sha": {
    id: "example-zhang-yixing-mian-sha",
    name: "张艺兴《面纱》· Example.mp4",
    videoPath: "./examples/zhang-yixing-mian-sha.mp4",
    metadata: readExampleMetadata(zhangYixingMianShaSource.meta),
  },
};

export function isExampleProject(id: string | undefined): id is ExampleProjectId {
  return id === "example-pink-venom" ||
    id === "example-jennie-mantra" ||
    id === "example-zhang-yixing-mian-sha";
}

export function getExampleProject(id: ExampleProjectId): SavedDanceMeta {
  const definition = exampleDefinitions[id];
  return {
    ...structuredClone(definition.metadata),
    id: definition.id,
    name: definition.name,
    ...(definition.compositionPreset
      ? { compositionPreset: definition.compositionPreset }
      : {}),
  };
}

export function getExampleProjects(): SavedDanceMeta[] {
  return EXAMPLE_PROJECT_IDS.map((id) => getExampleProject(id));
}

export function getExampleVideoPath(id: ExampleProjectId): string {
  return exampleDefinitions[id].videoPath;
}

export function withExampleProjects(dances: SavedDanceMeta[]): SavedDanceMeta[] {
  return [
    ...getExampleProjects(),
    ...dances.filter((dance) => !isExampleProject(dance.id)),
  ];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function createExampleCopy(
  exampleId: ExampleProjectId,
  existingProjects: SavedDanceMeta[] = [],
): SavedDanceMeta {
  const definition = exampleDefinitions[exampleId];
  const id = crypto.randomUUID();
  const now = Date.now();
  const nameStem = definition.name.replace(/\.[^.]+$/, "");
  const numberedCopy = new RegExp(`^${escapeRegExp(nameStem)} copy\\s*(\\d+)$`, "i");
  const latestNumber = existingProjects.reduce((latest, project) => {
    const projectName = project.name.replace(/\.[^.]+$/, "");
    const match = projectName.match(numberedCopy) ??
      (definition.allowLegacyGenericCopyName
        ? projectName.match(/^copy\s*(\d+)$/i)
        : null);
    const number = match ? Number(match[1]) : 0;
    return Number.isSafeInteger(number) ? Math.max(latest, number) : latest;
  }, 0);
  return {
    ...structuredClone(definition.metadata),
    id,
    name: `${nameStem} copy ${latestNumber + 1}.mp4`,
    createdAt: now,
    updatedAt: now,
    ...(definition.compositionPreset
      ? { compositionPreset: definition.compositionPreset }
      : {}),
  };
}

export function createExampleComposition(meta: SavedDanceMeta): PerformingClip[] | undefined {
  if (meta.compositionPreset !== "pink-venom") return undefined;
  return pinkVenomComposition.clips.map(({ template, name, start, end }) => {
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
