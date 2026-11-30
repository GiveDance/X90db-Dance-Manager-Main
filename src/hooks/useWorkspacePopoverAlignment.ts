"use client";

import { useLayoutEffect, type RefObject } from "react";

export function useWorkspacePopoverAlignment(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  menuRef: RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    if (!open) return;
    const align = () => {
      const anchor = anchorRef.current;
      const menu = menuRef.current;
      if (!anchor || !menu || !anchor.closest(".dm-workspace")) return;
      const right = anchor.getBoundingClientRect().right;
      const left = right - menu.offsetWidth;
      const shift =
        Math.max(16 - left, 0) -
        Math.max(right - (window.innerWidth - 16), 0);
      menu.style.transform = `translateX(${shift}px)`;
    };
    align();
    window.addEventListener("resize", align);
    return () => window.removeEventListener("resize", align);
  }, [open, anchorRef, menuRef]);
}
