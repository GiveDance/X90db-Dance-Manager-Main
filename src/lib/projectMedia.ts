import { getDanceBlob } from "./danceStore";
import {
  getExampleProject,
  getExampleVideoPath,
  isExampleProject,
  type ExampleProjectId,
} from "./exampleProject";

const exampleVideos = new Map<ExampleProjectId, Promise<Blob>>();

export async function getProjectVideo(id: string): Promise<Blob | null> {
  if (!isExampleProject(id)) return getDanceBlob(id);
  let exampleVideo = exampleVideos.get(id);
  if (!exampleVideo) {
    exampleVideo = (async () => {
      const response = await fetch(getExampleVideoPath(id));
      if (!response.ok) throw new Error(`Unable to load the bundled example video (${response.status}).`);
      const blob = await response.blob();
      const metadata = getExampleProject(id);
      if (blob.size !== metadata.size) throw new Error("The bundled example video is incomplete.");
      return new Blob([blob], { type: metadata.type });
    })().catch((error) => {
      exampleVideos.delete(id);
      console.error("Failed to load the bundled example video.", error);
      throw error;
    });
    exampleVideos.set(id, exampleVideo);
  }
  return exampleVideo;
}
