import type { PerformingProject, SavedDanceMeta } from "./types";
import { isExampleProject } from "./exampleProject";

export interface ProjectPair {
  id: string;
  learning?: SavedDanceMeta;
  performing?: PerformingProject;
  updatedAt: number;
}

function mediaKey(name: string, size: number | undefined, duration: number | undefined) {
  const normalizedName = name.toLocaleLowerCase().replace(/\.[^.]+$/, "");
  return `${normalizedName}:${size ?? 0}:${Math.round((duration ?? 0) * 10)}`;
}

export function pairProjects(dances: SavedDanceMeta[], performingProjects: PerformingProject[]): ProjectPair[] {
  const unusedPerforming = new Map(performingProjects.map((project) => [project.id, project]));
  const pairs: ProjectPair[] = dances.map((learning) => {
    if (isExampleProject(learning.id)) {
      return { id: learning.id, learning, updatedAt: learning.updatedAt };
    }
    const linked = performingProjects.find((project) => unusedPerforming.has(project.id) && project.learningProjectId === learning.id)
      ?? performingProjects.find((project) => unusedPerforming.has(project.id) && mediaKey(project.sourceName ?? project.name, project.size, project.duration) === mediaKey(learning.name, learning.size, learning.duration));
    if (linked) unusedPerforming.delete(linked.id);
    return { id: learning.id, learning, performing: linked, updatedAt: Math.max(learning.updatedAt, linked?.updatedAt ?? 0) };
  });
  for (const performing of unusedPerforming.values()) {
    pairs.push({ id: performing.id, performing, updatedAt: performing.updatedAt });
  }
  return pairs.sort((first, second) => second.updatedAt - first.updatedAt);
}
