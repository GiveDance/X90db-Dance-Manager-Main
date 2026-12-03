"use client";

import { useEffect, useRef, useState } from "react";
import { getProjectVideo } from "@/lib/projectMedia";
import { getPerformingProjectMedia } from "@/lib/performingStore";
import { scheduleProjectPreview } from "./projectPreviewPlayback";

export function useProjectPreview(learningId: string | undefined, performingId: string | undefined, enabled: boolean, presentation: string) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByUser = useRef<string | null>(null);
  const cancelAutoplay = useRef<() => void>(() => {});
  const [source, setSource] = useState<{ key: string; url: string } | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const key = `${learningId ?? ""}:${performingId ?? ""}`;
  const url = source?.key === key ? source.url : undefined;

  useEffect(() => {
    if (!learningId && !performingId) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    const load = async () => {
      let media: Blob | null = null;
      if (learningId) media = await getProjectVideo(learningId).catch(() => null);
      if (!media && performingId && !cancelled) media = await getPerformingProjectMedia(performingId).catch(() => null);
      if (cancelled) return;
      setLoadedKey(key);
      if (!media) return;
      objectUrl = URL.createObjectURL(media);
      setSource({ key, url: objectUrl });
    };
    void load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [key, learningId, performingId]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !url) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canPlay = () => enabled && !document.hidden && !reducedMotion.matches && pausedByUser.current !== key;
    const sync = () => {
      cancelAutoplay.current();
      cancelAutoplay.current = scheduleProjectPreview(video, canPlay);
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      cancelAutoplay.current();
      video.pause();
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [url, enabled, key, presentation]);

  return {
    videoRef,
    url,
    loading: Boolean(learningId || performingId) && loadedKey !== key,
    playing: playingKey === key,
    onPlay: () => setPlayingKey(key),
    onPause: () => setPlayingKey(null),
    toggle: () => {
      const video = videoRef.current;
      if (!video || !enabled) return;
      cancelAutoplay.current();
      if (video.paused) {
        pausedByUser.current = null;
        video.muted = true;
        void video.play().catch(() => {});
      } else {
        pausedByUser.current = key;
        video.pause();
      }
    },
  };
}
