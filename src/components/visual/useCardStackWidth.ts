"use client";

import { useEffect, useState, type RefObject } from "react";
import { fitCardStackWidth } from "./cardStackLayout";

export function useCardStackWidth(regionRef: RefObject<HTMLDivElement | null>, enabled: boolean) {
  const [width, setWidth] = useState<number | undefined>(undefined);

  useEffect(() => {
    const region = regionRef.current;
    if (!enabled || !region) return;
    const gallery = region.closest<HTMLElement>(".dm-gallery");
    const stack = region.querySelector<HTMLElement>(".dm-project-stack");
    const landscape = window.matchMedia("(orientation: landscape)");
    const measure = () => {
      if (!landscape.matches) {
        setWidth(stack?.clientWidth);
        return;
      }
      const regionBounds = region.getBoundingClientRect();
      const galleryBounds = gallery?.getBoundingClientRect() ?? regionBounds;
      const center = regionBounds.top + regionBounds.height / 2;
      const availableHeight = Math.min(center - galleryBounds.top, galleryBounds.bottom - center) * 2;
      setWidth(fitCardStackWidth(region.clientWidth, availableHeight));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(region);
    if (gallery) observer.observe(gallery);
    landscape.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      landscape.removeEventListener("change", measure);
    };
  }, [regionRef, enabled]);

  return width;
}
