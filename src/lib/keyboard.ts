export function isInteractiveShortcutTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(
    'button, input, textarea, select, a[href], [contenteditable]:not([contenteditable="false"]), [role="button"], [role="checkbox"], [role="switch"], [role="slider"], [role="scrollbar"], [role="separator"]',
  ) != null;
}
