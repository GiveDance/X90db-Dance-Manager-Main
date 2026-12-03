"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { createLibraryParticlePath, sampleAmbientParticlePath, type AmbientParticlePath } from "./ambientPaths";

interface Particle {
  x: number;
  y: number;
  age: number;
  lifetime: number;
  speed: number;
  color: number;
  path?: AmbientParticlePath;
}

const COLORS = ["#D3B5F1", "#AA73DB", "#D782C8", "#7977D9"];

export function AmbientBackground({ className, variant = "default" }: { className?: string; variant?: "default" | "subtle" }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      console.error("Ambient background: Canvas 2D is unavailable.");
      return;
    }
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const speed = variant === "subtle" ? .7 : 1;
    const sprites = COLORS.map((color) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 24;
      const glow = sprite.getContext("2d");
      if (glow) {
        const gradient = glow.createRadialGradient(12, 12, 0, 12, 12, 12);
        gradient.addColorStop(0, color);
        gradient.addColorStop(0.12, `${color}CC`);
        gradient.addColorStop(0.4, `${color}33`);
        gradient.addColorStop(1, `${color}00`);
        glow.fillStyle = gradient;
        glow.fillRect(0, 0, 24, 24);
      }
      return sprite;
    });
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    let particles: Particle[] = [];

    const seed = (): Particle => {
      const particle: Particle = {
        x: Math.random() * width,
        y: height * (0.2 + Math.random() * 0.6),
        age: 0,
        lifetime: 6 + Math.random() * 8,
        speed: (24 + Math.random() * 30) * speed,
        color: Math.floor(Math.random() * COLORS.length),
        path: variant === "subtle" ? createLibraryParticlePath() : undefined,
      };
      if (particle.path) {
        const point = sampleAmbientParticlePath(particle.path, width, height);
        particle.x = point.x;
        particle.y = point.y;
      }
      return particle;
    };

    const draw = (delta: number) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 0.32;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      for (const particle of particles) {
        const x = particle.x;
        const y = particle.y;
        if (particle.path) {
          const current = sampleAmbientParticlePath(particle.path, width, height);
          particle.path.progress += particle.speed * delta / (Math.max(1, width) * Math.hypot(1, current.slope));
          const next = sampleAmbientParticlePath(particle.path, width, height);
          particle.x = next.x;
          particle.y = next.y;
        } else {
          const nx = x / width;
          const ny = y / height;
          // A slowly evolving flow field curls the particles into loose ribbons.
          const angle =
            Math.sin(nx * 9 + elapsed * 0.12) * 2.4 +
            Math.cos(ny * 8 - nx * 4 - elapsed * 0.09) * 2.1;
          particle.x += Math.cos(angle) * particle.speed * delta;
          particle.y += Math.sin(angle) * particle.speed * delta;
        }
        particle.age += delta;
        if (
          particle.age > particle.lifetime ||
          particle.x < -20 || particle.x > width + 20 ||
          particle.y < height * 0.1 || particle.y > height * 0.9
        ) {
          Object.assign(particle, seed());
          continue;
        }
        const fade = Math.sin(Math.PI * particle.age / particle.lifetime);
        ctx.globalAlpha = fade * 0.45;
        ctx.strokeStyle = COLORS[particle.color];
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(particle.x, particle.y);
        ctx.stroke();
        ctx.drawImage(sprites[particle.color], particle.x - 5, particle.y - 5, 10, 10);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (lastTime && time - lastTime < 1000 / 30) return;
      const delta = lastTime ? Math.min(0.08, (time - lastTime) / 1000) : 1 / 30;
      lastTime = time;
      elapsed += delta;
      draw(delta);
    };

    const resume = () => {
      cancelAnimationFrame(frame);
      lastTime = 0;
      if (document.hidden || !width || !height) return;
      if (motion.matches) {
        ctx.clearRect(0, 0, width, height);
        draw(0);
      } else {
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      particles = Array.from(
        { length: Math.min(550, Math.max(140, Math.round(width * height / 2400))) },
        () => {
          const particle = seed();
          particle.age = Math.random() * particle.lifetime;
          return particle;
        },
      );
      resume();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion.addEventListener("change", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [variant]);

  return (
    <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 top-16 overflow-clip", className)} data-ambient-variant={variant} aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full" data-ambient-background />
    </div>
  );
}
