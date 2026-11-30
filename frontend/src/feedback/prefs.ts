import { storage } from "@/src/utils/storage";

import type { FeedbackPrefs } from "./types";

const KEY = "fx_feedback";
const DEFAULTS: FeedbackPrefs = { sound: true, haptic: true };

export async function loadPrefs(): Promise<FeedbackPrefs> {
  // Storage only accepts primitive values. Read legacy object values safely,
  // then persist preferences as a JSON string going forward.
  const raw: unknown = await storage.getItem(KEY, "");
  let decoded: unknown = raw;
  if (typeof raw === "string") {
    try { decoded = JSON.parse(raw); } catch { decoded = null; }
  }
  const stored = decoded && typeof decoded === "object" ? decoded as Partial<FeedbackPrefs> : {};
  return {
    sound: typeof stored.sound === "boolean" ? stored.sound : DEFAULTS.sound,
    haptic: typeof stored.haptic === "boolean" ? stored.haptic : DEFAULTS.haptic,
  };
}

export async function savePrefs(p: FeedbackPrefs): Promise<void> {
  if (!await storage.setItem(KEY, JSON.stringify(p))) throw new Error("Could not save feedback settings on this device.");
}
