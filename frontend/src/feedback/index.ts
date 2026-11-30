import { useEffect, useSyncExternalStore } from "react";

import { playSound } from "./sound";
import { vibrate } from "./haptics";
import { loadPrefs, savePrefs } from "./prefs";
import type { FeedbackName, FeedbackPrefs } from "./types";

export type { FeedbackName, FeedbackPrefs } from "./types";

let currentPrefs: FeedbackPrefs = { sound: true, haptic: true };
let ready = false;
let loading: Promise<FeedbackPrefs> | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const snapshot = () => currentPrefs;
const readySnapshot = () => ready;

export function setFeedbackPrefs(p: FeedbackPrefs): void {
  currentPrefs = p;
  ready = true;
  listeners.forEach((listener) => listener());
}

export function loadFeedbackPrefs(): Promise<FeedbackPrefs> {
  if (!loading) {
    loading = loadPrefs().then((prefs) => {
      if (!ready) setFeedbackPrefs(prefs);
      return currentPrefs;
    }).catch((error) => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}

export async function saveFeedbackPrefs(p: FeedbackPrefs): Promise<void> {
  await savePrefs(p);
  setFeedbackPrefs(p);
}

/** One shared preference snapshot for Account, call controls and event feedback. */
export function useFeedbackPrefs() {
  const prefs = useSyncExternalStore(subscribe, snapshot, snapshot);
  const loaded = useSyncExternalStore(subscribe, readySnapshot, readySnapshot);
  useEffect(() => { void loadFeedbackPrefs().catch(() => {}); }, []);
  return { prefs, ready: loaded, save: saveFeedbackPrefs };
}

/** No feedback until stored preferences have been loaded. */
export function feedback(name: FeedbackName): void {
  if (!ready) return;
  if (currentPrefs.sound) playSound(name);
  if (currentPrefs.haptic) void vibrate(name);
}
