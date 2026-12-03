export const PROJECT_PREVIEW_DELAY_MS = 200;

export function scheduleProjectPreview(video: HTMLVideoElement, canPlay: () => boolean) {
  const card = video.closest<HTMLElement>(".dm-stack-card");
  let disposed = false;
  let generation = 0;
  let frame = 0;
  let timer = 0;

  const cancelPending = () => {
    generation++;
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
  };

  const schedule = () => {
    cancelPending();
    video.pause();
    if (disposed || !canPlay()) return;
    const request = generation;
    frame = requestAnimationFrame(() => {
      const animations = card?.getAnimations() ?? [];
      void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
        if (disposed || request !== generation || !canPlay()) return;
        timer = window.setTimeout(() => {
          if (disposed || request !== generation || !canPlay()) return;
          video.muted = true;
          void video.play().catch(() => {});
        }, PROJECT_PREVIEW_DELAY_MS);
      });
    });
  };

  const onTransitionRun = (event: TransitionEvent) => {
    if (event.target === card && event.propertyName === "transform") schedule();
  };

  card?.addEventListener("transitionrun", onTransitionRun);
  schedule();
  return () => {
    disposed = true;
    cancelPending();
    card?.removeEventListener("transitionrun", onTransitionRun);
  };
}
