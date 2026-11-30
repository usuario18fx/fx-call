import { Platform } from "react-native";

import { RECIPES } from "./recipes";
import type { FeedbackName } from "./types";

// Web (and React Native Web) path: synthesize tones with the Web Audio API.
// No assets and no extra dependencies.
let ctx: any = null;

function getCtx(): any {
  if (Platform.OS !== "web") return null;
  const w = globalThis as any;
  if (!w || !w.AudioContext) return null;
  if (!ctx) {
    try {
      ctx = new w.AudioContext();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function playSound(name: FeedbackName): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  for (const n of RECIPES[name]) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = n.type;
    osc.frequency.value = n.freq;
    const t0 = now + n.start;
    const t1 = t0 + n.dur;
    const peak = n.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  }
}
