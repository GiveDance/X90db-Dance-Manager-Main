import { getProjectVideo } from "@/lib/projectMedia";
import { getPerformingProjectMedia } from "@/lib/performingStore";

export const COVER_SIZE = 768;
export const EDITORIAL_COVER_STYLES = ["nocturne", "monument", "kinetic", "folio"] as const;
export type EditorialCoverStyle = typeof EDITORIAL_COVER_STYLES[number];

export interface EditorialCoverSource {
  id: string;
  title: string;
  learningId?: string;
  performingId?: string;
  size?: number;
  duration?: number;
}

export interface EditorialCoverResult {
  url: string;
  cardUrl: string;
  frameTime: number;
  style: EditorialCoverStyle;
}

const covers = new Map<string, Promise<EditorialCoverResult | null>>();
let captureQueue: Promise<unknown> = Promise.resolve();

export function coverStyleForProject(id: string): EditorialCoverStyle {
  let hash = 2166136261;
  for (const character of id) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return EDITORIAL_COVER_STYLES[(hash >>> 0) % EDITORIAL_COVER_STYLES.length];
}

export function editorialCoverKey(source: EditorialCoverSource) {
  return JSON.stringify(["editorial-v7", source.id, source.title, source.learningId, source.performingId, source.size, source.duration]);
}

export function coverTitle(title: string) {
  return title.replace(/\.(mp4|mov|m4v|webm|avi|mkv)$/i, "").trim() || "UNTITLED";
}

export function midpointTime(duration: number) {
  return Number.isFinite(duration) && duration > 0 ? duration * 0.5 : null;
}

const COVER_LAYOUTS = {
  nocturne: { background: "#0b1013", ink: "#ecebe4", filter: "saturate(.72) brightness(1.02)", centerX: .5, centerY: .61 },
  monument: { background: "#101010", ink: "#dedbd3", filter: "grayscale(1) contrast(1.04) brightness(1.05)", centerX: .52, centerY: .60 },
  kinetic: { background: "#110d19", ink: "accent", filter: "saturate(.94) brightness(1.02)", centerX: .48, centerY: .60 },
  folio: { background: "#10120f", ink: "#f0e9d7", filter: "saturate(.74) sepia(.08) brightness(1.06)", centerX: .5, centerY: .61 },
} satisfies Record<EditorialCoverStyle, { background: string; ink: string; filter: string; centerX: number; centerY: number }>;

export function coverPhotoFrame(imageWidth: number, imageHeight: number, style: EditorialCoverStyle) {
  const layout = COVER_LAYOUTS[style];
  const scale = Math.min(COVER_SIZE / imageWidth, COVER_SIZE * .72 / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    x: (COVER_SIZE - width) * layout.centerX,
    y: COVER_SIZE * layout.centerY - height / 2,
    width,
    height,
  };
}

export function splitEditorialTitle(title: string) {
  const label = coverTitle(title);
  const separator = /\s[-–—|:]\s/.exec(label);
  if (separator) return { eyebrow: label.slice(0, separator.index), headline: label.slice(separator.index + separator[0].length) };
  return { eyebrow: "", headline: label };
}

function waitForVideo(video: HTMLVideoElement, eventName: "loadedmetadata" | "seeked", start: () => void) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener(eventName, loaded);
      video.removeEventListener("error", failed);
    };
    const loaded = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error("Unable to decode the editorial cover frame.")); };
    const timeout = window.setTimeout(failed, 10_000);
    video.addEventListener(eventName, loaded, { once: true });
    video.addEventListener("error", failed, { once: true });
    try { start(); } catch { failed(); }
  });
}

function wrapTitle(context: CanvasRenderingContext2D, title: string, maxWidth: number): string[] {
  const words = title.split(/\s+/).flatMap((word) => {
    if (context.measureText(word).width <= maxWidth) return [word];
    const chunks: string[] = [];
    let chunk = "";
    for (const character of word) {
      if (chunk && context.measureText(chunk + character).width > maxWidth) { chunks.push(chunk); chunk = ""; }
      chunk += character;
    }
    if (chunk) chunks.push(chunk);
    return chunks;
  });
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && context.measureText(candidate).width > maxWidth) { lines.push(current); current = word; }
    else current = candidate;
  }
  if (current) lines.push(current);
  return lines;
}

function drawCoverTitle(
  context: CanvasRenderingContext2D,
  text: string,
  options: { x: number; y: number; width: number; height: number; size: number; font: string; ink: string; align?: CanvasTextAlign; condensed?: number; rotation?: number; uppercase?: boolean },
) {
  const condensed = options.condensed ?? 1;
  const label = options.uppercase === false ? text : text.toLocaleUpperCase();
  let size = options.size;
  let lines: string[] = [];
  while (size >= 12) {
    context.font = options.font.replace("SIZE", String(size));
    lines = wrapTitle(context, label, options.width / condensed);
    if (lines.length * size * .96 <= options.height) break;
    size -= 1;
  }
  context.save();
  context.fillStyle = options.ink;
  context.textAlign = options.align ?? "center";
  context.textBaseline = "top";
  context.translate(options.x, options.y);
  context.rotate((options.rotation ?? 0) * Math.PI / 180);
  context.scale(condensed, 1);
  for (const [index, line] of lines.entries()) {
    context.fillText(line, 0, index * size * .96, options.width / condensed);
  }
  context.restore();
}

function resolveCoverAccent() {
  return getComputedStyle(document.documentElement).getPropertyValue("--dm-accent").trim() || "#d3b5f1";
}

export function composeEditorialCover(image: CanvasImageSource, imageWidth: number, imageHeight: number, title: string, style: EditorialCoverStyle, clearEdges = false) {
  const canvas = document.createElement("canvas");
  canvas.width = COVER_SIZE;
  canvas.height = COVER_SIZE;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas is unavailable.");
  const palette = COVER_LAYOUTS[style];
  const accent = resolveCoverAccent();
  context.fillStyle = palette.background;
  context.fillRect(0, 0, COVER_SIZE, COVER_SIZE);

  const fillScale = Math.max(COVER_SIZE / imageWidth, COVER_SIZE / imageHeight);
  if (clearEdges) {
    context.drawImage(image, (COVER_SIZE - imageWidth * fillScale) / 2, (COVER_SIZE - imageHeight * fillScale) / 2, imageWidth * fillScale, imageHeight * fillScale);
    return canvas.toDataURL("image/jpeg", .88);
  } else {
    context.save();
    context.globalAlpha = .3;
    context.filter = "blur(30px) saturate(.6) brightness(.65)";
    context.drawImage(image, (COVER_SIZE - imageWidth * fillScale) / 2, (COVER_SIZE - imageHeight * fillScale) / 2, imageWidth * fillScale, imageHeight * fillScale);
    context.restore();

    const frame = coverPhotoFrame(imageWidth, imageHeight, style);
    const photo = document.createElement("canvas");
    photo.width = COVER_SIZE;
    photo.height = COVER_SIZE;
    const photograph = photo.getContext("2d");
    if (!photograph) throw new Error("Canvas is unavailable.");
    photograph.filter = palette.filter;
    photograph.drawImage(image, frame.x, frame.y, frame.width, frame.height);
    photograph.filter = "none";
    photograph.globalCompositeOperation = "destination-in";
    const verticalFeather = photograph.createLinearGradient(0, frame.y, 0, frame.y + frame.height);
    verticalFeather.addColorStop(0, "transparent");
    verticalFeather.addColorStop(.13, "#000");
    verticalFeather.addColorStop(.92, "#000");
    verticalFeather.addColorStop(1, "transparent");
    photograph.fillStyle = verticalFeather;
    photograph.fillRect(0, 0, COVER_SIZE, COVER_SIZE);
    const horizontalFeather = photograph.createLinearGradient(frame.x, 0, frame.x + frame.width, 0);
    horizontalFeather.addColorStop(0, "transparent");
    horizontalFeather.addColorStop(.045, "#000");
    horizontalFeather.addColorStop(.955, "#000");
    horizontalFeather.addColorStop(1, "transparent");
    photograph.fillStyle = horizontalFeather;
    photograph.fillRect(0, 0, COVER_SIZE, COVER_SIZE);
    context.drawImage(photo, 0, 0);
  }

  const atmosphere = context.createLinearGradient(0, COVER_SIZE * .12, 0, COVER_SIZE * .42);
  atmosphere.addColorStop(0, palette.background);
  atmosphere.addColorStop(.45, `${palette.background}eb`);
  atmosphere.addColorStop(1, `${palette.background}00`);
  context.fillStyle = atmosphere;
  context.fillRect(0, 0, COVER_SIZE, COVER_SIZE);

  const parts = splitEditorialTitle(title);
  const condensedFont = '900 SIZEpx Impact, "Arial Narrow", "Helvetica Neue", "PingFang SC", sans-serif';
  const displayFont = 'italic 900 SIZEpx Impact, "Arial Narrow", "Helvetica Neue", "PingFang SC", sans-serif';
  const serifFont = 'italic 600 SIZEpx Georgia, "Palatino Linotype", "Songti SC", serif';
  const sansFont = '600 SIZEpx "Helvetica Neue", "PingFang SC", sans-serif';
  const eyebrow = (x: number, y: number, align: CanvasTextAlign = "center") => {
    if (parts.eyebrow) drawCoverTitle(context, parts.eyebrow, { x, y, width: COVER_SIZE * .56, height: 28, size: 19, font: sansFont, ink: accent, align });
  };

  if (style === "nocturne") {
    eyebrow(COVER_SIZE * .5, COVER_SIZE * .115);
    drawCoverTitle(context, parts.headline, { x: COVER_SIZE * .5, y: COVER_SIZE * .165, width: COVER_SIZE * .66, height: COVER_SIZE * .15, size: 73, font: displayFont, condensed: .78, ink: palette.ink });
  } else if (style === "monument") {
    drawCoverTitle(context, parts.headline, { x: COVER_SIZE * .22, y: COVER_SIZE * .135, width: COVER_SIZE * .6, height: COVER_SIZE * .19, size: 82, font: condensedFont, condensed: .72, ink: palette.ink, align: "left" });
    eyebrow(COVER_SIZE * .76, COVER_SIZE * .345, "right");
  } else if (style === "kinetic") {
    eyebrow(COVER_SIZE * .5, COVER_SIZE * .115);
    drawCoverTitle(context, parts.headline, { x: COVER_SIZE * .48, y: COVER_SIZE * .175, width: COVER_SIZE * .74, height: COVER_SIZE * .17, size: 90, font: displayFont, condensed: .88, ink: accent, rotation: -4 });
  } else {
    eyebrow(COVER_SIZE * .5, COVER_SIZE * .11);
    drawCoverTitle(context, parts.headline, { x: COVER_SIZE * .5, y: COVER_SIZE * .16, width: COVER_SIZE * .67, height: COVER_SIZE * .18, size: 58, font: serifFont, ink: palette.ink, uppercase: false });
  }
  return canvas.toDataURL("image/jpeg", .88);
}

async function buildEditorialCover(source: EditorialCoverSource): Promise<EditorialCoverResult | null> {
  let media: Blob | null = null;
  if (source.learningId) media = await getProjectVideo(source.learningId).catch(() => null);
  if (!media && source.performingId) media = await getPerformingProjectMedia(source.performingId).catch(() => null);
  if (!media) return null;
  const video = document.createElement("video");
  const url = URL.createObjectURL(media);
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    await waitForVideo(video, "loadedmetadata", () => { video.src = url; });
    const frameTime = midpointTime(video.duration);
    if (frameTime === null) return null;
    await waitForVideo(video, "seeked", () => { video.currentTime = frameTime; });
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth || !video.videoHeight) return null;
    const style = coverStyleForProject(source.id);
    return {
      url: composeEditorialCover(video, video.videoWidth, video.videoHeight, source.title, style),
      cardUrl: composeEditorialCover(video, video.videoWidth, video.videoHeight, source.title, style, true),
      frameTime,
      style,
    };
  } catch {
    return null;
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

export function getEditorialCover(source: EditorialCoverSource) {
  const key = editorialCoverKey(source);
  const cached = covers.get(key);
  if (cached) return cached;
  const request = captureQueue.then(() => buildEditorialCover(source)).catch(() => null);
  captureQueue = request;
  covers.set(key, request);
  const oldest = covers.keys().next().value;
  if (covers.size > 48 && oldest) covers.delete(oldest);
  void request.then((result) => {
    if (!result && covers.get(key) === request) covers.delete(key);
  });
  return request;
}
