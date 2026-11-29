"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { consumeWheelGesture, createWheelGesture } from "./libraryNavigation";

export function useGallerySwipe(onStep: (direction: number) => void, enabled: boolean, horizontal: boolean) {
  const regionRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef(createWheelGesture());
  const suppressClickUntil = useRef(0);
  const stepRef = useRef(onStep);

  useLayoutEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);

  useEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    let touchStart: { x: number; y: number } | null = null;
    const wheel = (event: WheelEvent) => {
      if (!enabled || event.ctrlKey || event.metaKey) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const rawDelta = horizontal ? event.deltaX : event.deltaY;
      if (Math.abs(rawDelta) < 0.01) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? region.clientHeight : 1;
      const direction = consumeWheelGesture(gestureRef.current, rawDelta * unit, performance.now());
      if (direction) stepRef.current(direction);
    };
    const touchDown = (event: PointerEvent) => {
      if (enabled && event.pointerType === "touch" && event.isPrimary) touchStart = { x: event.clientX, y: event.clientY };
    };
    const touchUp = (event: PointerEvent) => {
      if (!touchStart || event.pointerType !== "touch") return;
      const delta = horizontal ? touchStart.x - event.clientX : touchStart.y - event.clientY;
      touchStart = null;
      if (Math.abs(delta) >= 48) {
        suppressClickUntil.current = performance.now() + 500;
        stepRef.current(Math.sign(delta));
      }
    };
    const cancel = () => { touchStart = null; };
    const click = (event: MouseEvent) => {
      if (performance.now() < suppressClickUntil.current) {
        event.preventDefault();
        event.stopPropagation();
        suppressClickUntil.current = 0;
      }
    };
    region.addEventListener("wheel", wheel, { passive: false });
    region.addEventListener("pointerdown", touchDown);
    region.addEventListener("pointerup", touchUp);
    region.addEventListener("pointercancel", cancel);
    region.addEventListener("click", click, true);
    return () => {
      region.removeEventListener("wheel", wheel);
      region.removeEventListener("pointerdown", touchDown);
      region.removeEventListener("pointerup", touchUp);
      region.removeEventListener("pointercancel", cancel);
      region.removeEventListener("click", click, true);
    };
  }, [enabled, horizontal]);

  return regionRef;
}
