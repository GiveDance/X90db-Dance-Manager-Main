"use client";

import { useEffect, useRef } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";

interface LandingExperienceProps {
  onPractice: () => void;
  onPerformance: () => void;
  onProjects: () => void;
  onMotion: () => void;
  projectCount: number;
  projectsLoading: boolean;
  active?: boolean;
}

/** Isolate the approved landing design so its CSS and animations cannot affect workspaces. */
export function LandingExperience({
  onPractice, onPerformance, onProjects, onMotion, projectCount, projectsLoading, active = true,
}: LandingExperienceProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const { language, setLanguage } = useLanguage();

  useEffect(() => {
    const sendState = () => frameRef.current?.contentWindow?.postMessage({
      type: "rhyvision-home-state", projectCount, projectsLoading, active, language,
    }, window.location.origin);
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      const data = event.data;
      if (!data || data.type !== "rhyvision-home") return;
      if (data.action === "ready") { sendState(); return; }
      if (!["practice", "performance", "projects", "language", "motion"].includes(data.action)) return;
      if (!active) return;
      if (data.language === "en" || data.language === "zh") {
        setLanguage(data.language === "en" ? "en" : "zh-CN");
      }
      if (data.action === "practice") onPractice();
      if (data.action === "performance") onPerformance();
      if (data.action === "projects") onProjects();
      if (data.action === "motion") onMotion();
    };
    window.addEventListener("message", receive);
    sendState();
    return () => window.removeEventListener("message", receive);
  }, [onPractice, onPerformance, onProjects, onMotion, projectCount, projectsLoading, active, language, setLanguage]);

  return (
    <iframe
      ref={frameRef}
      src="./rhyvision-home/index.html"
      title="Rhyvision — Home and our story"
      allow="autoplay"
      onLoad={() => frameRef.current?.contentWindow?.postMessage({
        type: "rhyvision-home-state", projectCount, projectsLoading, active, language,
      }, window.location.origin)}
      style={{ display: "block", width: "100%", height: "100%", border: 0, background: "#100a19" }}
    />
  );
}
