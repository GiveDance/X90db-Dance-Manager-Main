"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_CD_VIEW_SETTINGS, normalizeCDViewSettings, type CDViewSettingKey, type CDViewSettings } from "./cdViewSettings";

const STORAGE_KEY = "dance-manager:cd-view:v1";
const listeners = new Set<() => void>();
let current: Readonly<CDViewSettings> = DEFAULT_CD_VIEW_SETTINGS;
let initialized = false;

function readSettings(): Readonly<CDViewSettings> {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? normalizeCDViewSettings(JSON.parse(saved)) : DEFAULT_CD_VIEW_SETTINGS;
  } catch {
    return DEFAULT_CD_VIEW_SETTINGS;
  }
}

function notify() {
  for (const listener of listeners) listener();
}

function syncStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  current = readSettings();
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", syncStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", syncStorage);
  };
}

function getSnapshot() {
  if (!initialized && typeof window !== "undefined") {
    initialized = true;
    current = readSettings();
  }
  return current;
}

function getServerSnapshot() {
  return DEFAULT_CD_VIEW_SETTINGS;
}

function saveSettings(settings: CDViewSettings) {
  current = normalizeCDViewSettings(settings);
  initialized = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {}
  notify();
}

function updateSetting(key: CDViewSettingKey, value: number) {
  if (Number.isFinite(value)) saveSettings({ ...getSnapshot(), [key]: value });
}

function resetSettings() {
  saveSettings({ ...DEFAULT_CD_VIEW_SETTINGS });
}

export function useCDViewSettings() {
  const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { settings, updateSetting, resetSettings };
}
