import { beatPulseAppearance } from "./beatPulse";

export interface CountInPalette {
  pulse: string;
  muted: string;
  text: string;
}

export function readCountInPalette(style = getComputedStyle(document.documentElement)): CountInPalette {
  return {
    pulse: style.getPropertyValue("--dm-count-in-pulse").trim() || `rgb(${beatPulseAppearance(0, false, true).color})`,
    muted: style.getPropertyValue("--dm-count-in-muted").trim() || `rgb(${beatPulseAppearance(0, false, false).color})`,
    text: style.getPropertyValue("--dm-count-in-text").trim() || "white",
  };
}
