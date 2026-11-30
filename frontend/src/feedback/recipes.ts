import type { FeedbackName, Note } from "./types";

export type { FeedbackName, Note } from "./types";

// Per-event tone recipes. Web synthesizes these live with the Web Audio API;
// native renders them once to a cached WAV and plays them via expo-audio.
export const RECIPES: Record<FeedbackName, Note[]> = {
  tap: [{ freq: 880, start: 0, dur: 0.04, type: "sine", gain: 0.12 }],
  toggleOn: [
    { freq: 660, start: 0, dur: 0.06, type: "sine", gain: 0.14 },
    { freq: 990, start: 0.05, dur: 0.06, type: "sine", gain: 0.14 },
  ],
  toggleOff: [
    { freq: 520, start: 0, dur: 0.07, type: "sine", gain: 0.14 },
    { freq: 320, start: 0.05, dur: 0.07, type: "sine", gain: 0.14 },
  ],
  join: [
    { freq: 587, start: 0, dur: 0.09, type: "triangle", gain: 0.16 },
    { freq: 880, start: 0.08, dur: 0.12, type: "triangle", gain: 0.16 },
  ],
  leave: [
    { freq: 440, start: 0, dur: 0.1, type: "triangle", gain: 0.16 },
    { freq: 294, start: 0.09, dur: 0.18, type: "triangle", gain: 0.16 },
  ],
  connect: [
    { freq: 659, start: 0, dur: 0.08, type: "sine", gain: 0.14 },
    { freq: 988, start: 0.07, dur: 0.1, type: "sine", gain: 0.14 },
  ],
  reconnecting: [
    { freq: 392, start: 0, dur: 0.1, type: "square", gain: 0.1 },
    { freq: 392, start: 0.15, dur: 0.1, type: "square", gain: 0.1 },
  ],
  messageIn: [
    { freq: 1175, start: 0, dur: 0.07, type: "sine", gain: 0.13 },
    { freq: 1568, start: 0.06, dur: 0.09, type: "sine", gain: 0.13 },
  ],
  messageOut: [{ freq: 784, start: 0, dur: 0.05, type: "sine", gain: 0.12 }],
  warning: [
    { freq: 740, start: 0, dur: 0.12, type: "square", gain: 0.12 },
    { freq: 554, start: 0.13, dur: 0.16, type: "square", gain: 0.12 },
  ],
  error: [
    { freq: 220, start: 0, dur: 0.18, type: "sawtooth", gain: 0.12 },
    { freq: 180, start: 0.16, dur: 0.22, type: "sawtooth", gain: 0.12 },
  ],
  success: [
    { freq: 784, start: 0, dur: 0.08, type: "sine", gain: 0.15 },
    { freq: 1047, start: 0.07, dur: 0.12, type: "sine", gain: 0.15 },
  ],
  security: [
    { freq: 988, start: 0, dur: 0.08, type: "square", gain: 0.12 },
    { freq: 1319, start: 0.08, dur: 0.1, type: "square", gain: 0.12 },
  ],
};
