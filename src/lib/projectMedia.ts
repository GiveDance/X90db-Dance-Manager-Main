import { getDanceBlob } from "./danceStore";
import { EXAMPLE_VIDEO_PATH, getExampleProject, isExampleProject } from "./exampleProject";

let exampleVideo: Promise<Blob> | null = null;

export async function getProjectVideo(id: string): Promise<Blob | null> {
  if (!isExampleProject(id)) return getDanceBlob(id);
  if (!exampleVideo) {
    exampleVideo = (async () => {
      const response = await fetch(EXAMPLE_VIDEO_PATH);
      if (!response.ok) throw new Error(`Unable to load the bundled example video (${response.status}).`);
      const blob = await response.blob();
      const metadata = getExampleProject();
      if (blob.size !== metadata.size) throw new Error("The bundled example video is incomplete.");
      return new Blob([blob], { type: metadata.type });
    })().catch((error) => {
      exampleVideo = null;
      console.error("Failed to load the bundled example video.", error);
      throw error;
    });
  }
  return exampleVideo;
}
