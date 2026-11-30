import { storage } from "@/src/utils/storage";

import type { FeedbackPrefs } from "./types";

const KEY = "fx_feedback";
const DEFAULTS: FeedbackPrefs = { sound: true, haptic: true };

export async function loadPrefs(): Promise<FeedbackPrefs> {
  const stored = await storage.getItem<FeedbackPrefs>(KEY, DEFAULTS);
  return {
    sound: typeof stored?.sound === "boolean" ? stored.sound : DEFAULTS.sound,
    haptic: typeof stored?.haptic === "boolean" ? stored.haptic : DEFAULTS.haptic,
  };
}

export async function savePrefs(p: FeedbackPrefs): Promise<void> {
  if (!await storage.setItem(KEY, p)) throw new Error("Could not save feedback settings on this device.");
}
