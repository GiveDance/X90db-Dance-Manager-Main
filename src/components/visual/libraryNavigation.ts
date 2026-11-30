export type LibraryView = "cards" | "cd";

export interface WheelGesture {
  lastEventAt: number;
  accumulated: number;
  triggered: boolean;
  triggeredAt: number;
  previousMagnitude: number;
  peakMagnitude: number;
  decelerated: boolean;
  direction: number;
}

export function createWheelGesture(): WheelGesture {
  return { lastEventAt: -Infinity, accumulated: 0, triggered: false, triggeredAt: -Infinity, previousMagnitude: 0, peakMagnitude: 0, decelerated: false, direction: 0 };
}

export function consumeWheelGesture(gesture: WheelGesture, delta: number, now: number): -1 | 0 | 1 {
  const magnitude = Math.abs(delta);
  if (!Number.isFinite(delta) || magnitude < 1) return 0;
  const direction = Math.sign(delta);
  const reversed = direction !== gesture.direction && magnitude >= 4;
  const freshImpulse = gesture.triggered && gesture.decelerated && now - gesture.triggeredAt >= 110 && magnitude >= Math.max(6, gesture.previousMagnitude * 1.65);
  if (now - gesture.lastEventAt > 100 || reversed || freshImpulse) {
    gesture.accumulated = 0;
    gesture.triggered = false;
    gesture.peakMagnitude = 0;
    gesture.decelerated = false;
  }
  gesture.lastEventAt = now;
  gesture.previousMagnitude = magnitude;
  gesture.peakMagnitude = Math.max(gesture.peakMagnitude, magnitude);
  if (gesture.triggered && magnitude <= gesture.peakMagnitude * .55) gesture.decelerated = true;
  if (gesture.triggered) return 0;
  gesture.direction = direction;
  if (direction !== Math.sign(gesture.accumulated)) gesture.accumulated = 0;
  gesture.accumulated += delta;
  if (Math.abs(gesture.accumulated) < 32) return 0;
  gesture.triggered = true;
  gesture.triggeredAt = now;
  return gesture.accumulated > 0 ? 1 : -1;
}

export function projectArcPosition(offset: number, settings: Readonly<CDViewSettings> = DEFAULT_CD_VIEW_SETTINGS) {
  const angle = offset * settings.angleStep * Math.PI / 180;
  const curve = 1 - Math.cos(angle);
  return {
    x: Math.sin(angle) * settings.spacing,
    y: -Math.sin(angle) * settings.slope - curve * settings.curvature,
    depth: -curve * settings.depth,
    tiltX: Math.max(-78, Math.min(78, settings.tiltX + Math.abs(offset) * settings.tiltXStep)),
    tiltY: Math.max(-78, Math.min(78, settings.tiltY + offset * settings.tiltYStep)),
    rotation: settings.rotation + offset * settings.rotationStep,
  };
}

export interface ProjectDeletionTarget {
  learningId?: string;
  performingId?: string;
}

export async function deleteProjectVersions(
  target: ProjectDeletionTarget,
  deleteLearning: (id: string) => void | Promise<void>,
  deletePerforming: (id: string) => void | Promise<void>,
) {
  const operations: Promise<void>[] = [];
  const { learningId, performingId } = target;
  if (learningId) operations.push(Promise.resolve().then(() => deleteLearning(learningId)));
  if (performingId) operations.push(Promise.resolve().then(() => deletePerforming(performingId)));
  const results = await Promise.allSettled(operations);
  return results.length > 0 && results.every((result) => result.status === "fulfilled");
}
import { DEFAULT_CD_VIEW_SETTINGS, type CDViewSettings } from "./cdViewSettings";
