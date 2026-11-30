"use client";

import Image from "next/image";
import { Eye, FolderOpen, Pause, Play, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DevToolsButton } from "./DevToolsButton";
import { BrandButton, BrandWordmark } from "./visual/Brand";
import { useHomeCopy } from "./visual/useHomeCopy";
import { charlotteCardPosition, charlotteHomeGlow } from "./visual/charlotteHomeMotion";

const dancers = [
  { file: "contemporary", angle: 205, tilt: -17, credit: "Contemporary · Morgan Petroski", photo: "dancing-woman-on-stageb-LsMxdW1zWEQ" },
  { file: "urban", angle: 250, tilt: 12, credit: "Expression · Ahmad Odeh", photo: "dancing-woman-on-concrete-pavement-JhqhGfX_Wd8" },
  { file: "breaking", angle: 295, tilt: 17, credit: "Breaking · Ilja Tulit", photo: "man-in-white-dress-shirt-and-white-pants-jumping-on-brown-wooden-floor-ucAMMD36Si0" },
  { file: "freestyle", angle: 340, tilt: -12, credit: "Freestyle · Karsten Winegeart", photo: "bald-man-in-sunglasses-dancing-in-studio-SQ5SFrjoXy4" },
  { file: "stage", angle: 25, tilt: 15, credit: "Stage · Samantha Weisburg", photo: "group-of-people-performing-on-stage-hFTcxZFsG6g" },
  { file: "ballet", angle: 70, tilt: -17, credit: "Ballet · Hudson Hintze", photo: "photography-of-dancing-ballerina-pzgn0feLJwg" },
  { file: "street", angle: 115, tilt: 14, credit: "Street · Karsten Winegeart", photo: "man-jumping-against-stone-wall-austin-UicC_FIozPc" },
  { file: "classical", angle: 160, tilt: -10, credit: "Classical · Gang Hao", photo: "ballerina-in-white-tutu-dancing-zCZzSK5yX5A" },
];

export function LandingExperience({ onPractice, onPerformance, onProjects, projectCount, projectsLoading }: {
  onPractice: () => void;
  onPerformance: () => void;
  onProjects: () => void;
  projectCount: number;
  projectsLoading: boolean;
}) {
  const copy = useHomeCopy();
  const rootRef = useRef<HTMLElement>(null);
  const elapsedRef = useRef(0);
  const cardMotionRef = useRef(dancers.map(() => ({ elapsed: 0, hovered: false, focused: false })));
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>(".dm-dancer"));
    const field = root.querySelector<HTMLElement>(".dm-dancer-field");
    const cardMotion = cardMotionRef.current;
    let frame = 0;
    let elapsed = elapsedRef.current;
    let previousTime: number | null = null;
    let width = root.clientWidth;
    let height = root.clientHeight;
    const position = () => {
      cards.forEach((card, index) => {
        const placement = charlotteCardPosition(cardMotion[index].elapsed, index, dancers[index].angle, dancers[index].tilt, width, height);
        card.style.transform = `translate(-50%, -50%) translate3d(${placement.x.toFixed(2)}px, ${placement.y.toFixed(2)}px, 0)`;
        card.style.setProperty("--card-tilt", `${placement.tilt.toFixed(2)}deg`);
      });
    };
    const animate = (now: number) => {
      if (previousTime !== null) {
        const delta = Math.min(now - previousTime, 64);
        elapsed += delta;
        for (const motion of cardMotion) {
          if (!motion.hovered && !motion.focused) motion.elapsed += delta;
        }
      }
      elapsedRef.current = elapsed;
      previousTime = now;
      position();
      const glow = charlotteHomeGlow(elapsed);
      root.style.setProperty("--glow-scale", glow.scale.toFixed(4));
      root.style.setProperty("--glow-opacity", glow.opacity.toFixed(4));
      frame = window.requestAnimationFrame(animate);
    };
    const sync = () => {
      window.cancelAnimationFrame(frame);
      previousTime = null;
      const running = !paused && !reducedMotion && !document.hidden;
      root.dataset.motionRunning = String(running);
      if (reducedMotion) {
        root.style.removeProperty("--glow-scale");
        root.style.removeProperty("--glow-opacity");
      }
      if (document.hidden) cards.forEach((card, index) => {
        cardMotion[index].hovered = false;
        cardMotion[index].focused = false;
        card.classList.remove("is-active");
      });
      if (!running && field) field.style.transform = "";
      if (running) frame = window.requestAnimationFrame(animate);
    };
    const observer = new ResizeObserver(() => {
      width = root.clientWidth;
      height = root.clientHeight;
      position();
    });
    observer.observe(root);
    const cleanups = cards.map((card, index) => {
      const motion = cardMotion[index];
      const update = () => card.classList.toggle("is-active", motion.hovered || motion.focused);
      const enter = () => { motion.hovered = true; update(); };
      const leave = () => { motion.hovered = false; update(); };
      const focus = () => { motion.focused = true; update(); };
      const blur = () => { motion.focused = false; update(); };
      card.addEventListener("pointerenter", enter);
      card.addEventListener("pointerleave", leave);
      card.addEventListener("focus", focus);
      card.addEventListener("blur", blur);
      return () => {
        card.removeEventListener("pointerenter", enter);
        card.removeEventListener("pointerleave", leave);
        card.removeEventListener("focus", focus);
        card.removeEventListener("blur", blur);
      };
    });
    const pointerMove = (event: PointerEvent) => {
      if (!field || paused || reducedMotion || event.pointerType !== "mouse" || cardMotion.some((motion) => motion.hovered || motion.focused)) return;
      const bounds = root.getBoundingClientRect();
      const horizontal = ((event.clientX - bounds.left) / width - .5) * 10;
      const vertical = ((event.clientY - bounds.top) / height - .5) * 8;
      field.style.transform = `translate3d(${horizontal.toFixed(2)}px, ${vertical.toFixed(2)}px, 0)`;
    };
    const pointerLeave = () => { if (field) field.style.transform = ""; };
    root.addEventListener("pointermove", pointerMove);
    root.addEventListener("pointerleave", pointerLeave);
    position();
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.cancelAnimationFrame(frame);
      root.dataset.motionRunning = "false";
      observer.disconnect();
      for (const cleanup of cleanups) cleanup();
      root.removeEventListener("pointermove", pointerMove);
      root.removeEventListener("pointerleave", pointerLeave);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused, reducedMotion]);

  return (
    <section ref={rootRef} className="dm-landing" data-paused={paused || reducedMotion} aria-label="Dance Manager">
      <div className="dm-landing-glow" aria-hidden="true" />
      <div className="dm-home-topline">
        <BrandWordmark />
        <span className="dm-eyebrow dm-edition">FOR EVERY BODY. EVERY BEAT.</span>
        <div className="dm-home-tools">
          <BrandButton variant="quiet" className="dm-motion-control" onClick={() => setPaused(!paused)} aria-pressed={paused || reducedMotion} disabled={reducedMotion}>
            {paused || reducedMotion ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            <span>{reducedMotion ? copy.reduced : paused ? copy.resume : copy.pause}</span>
          </BrandButton>
          <DevToolsButton showLibraryControls />
        </div>
      </div>
      <div className="dm-orbit" aria-hidden="true" />
      <div className="dm-dancer-field">
        {dancers.map((dancer, index) => (
          <figure key={dancer.file} className="dm-dancer" tabIndex={0} role="group" aria-label={dancer.credit} style={{ "--order": index } as CSSProperties}>
            <div className="dm-dancer-photo">
              <Image src={`./images/dancers/${dancer.file}.jpg`} alt="" width={600} height={750} priority={index < 3} draggable={false} />
            </div>
          </figure>
        ))}
      </div>
      <div className="dm-hero-copy">
        <p className="dm-hero-kicker">{copy.kicker}</p>
        <h1 lang="en" aria-label="Move to your own rhythm">
          <span>MOVE TO</span><em>your own</em><span>RHYTHM.</span>
        </h1>
        <p className="dm-hero-description">{copy.description}<span>{copy.subheading}</span></p>
        <div className="dm-hero-actions">
          <BrandButton variant="primary" onClick={onPractice}><Eye aria-hidden="true" />{copy.practice}</BrandButton>
          <BrandButton onClick={onPerformance}><Sparkles aria-hidden="true" />{copy.performance}</BrandButton>
          <BrandButton className="dm-projects-entry" onClick={onProjects} aria-label={projectsLoading ? copy.loading : `${copy.projects} (${projectCount})`}>
            <FolderOpen aria-hidden="true" />{copy.projects}<span className="dm-project-count" aria-hidden="true">{projectsLoading ? "…" : projectCount}</span>
          </BrandButton>
        </div>
      </div>
      <footer className="dm-home-footer">
        <p>Designed for Y90dB<span>Human × Intelligence · Studio 8 × Give</span></p>
        <span className="dm-eyebrow dm-footer-motto">EVERY BODY HAS A RHYTHM</span>
        <details className="dm-photo-credits">
          <summary>{copy.credits} ↗</summary>
          <div><p>Photography · Unsplash</p>{dancers.map((dancer) => <a key={dancer.file} href={`https://unsplash.com/photos/${dancer.photo}`} target="_blank" rel="noreferrer">{dancer.credit}</a>)}<a href="https://unsplash.com/license" target="_blank" rel="noreferrer">Unsplash License</a></div>
        </details>
      </footer>
    </section>
  );
}
