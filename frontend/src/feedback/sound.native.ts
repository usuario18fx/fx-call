import { RECIPES } from "./recipes";
import type { FeedbackName, Note } from "./types";

// Native path uses current expo-audio and File/Paths APIs (no legacy FS).
// Required before a native bundle: yarn expo install expo-audio expo-file-system
interface AudioPlayerLike {
  play(): void;
  remove(): void;
  addListener(event: "playbackStatusUpdate", listener: (status: { didJustFinish: boolean }) => void): { remove(): void };
}
interface NativeAudio {
  createAudioPlayer(source: string): AudioPlayerLike;
}
interface CacheFile {
  readonly uri: string;
  create(options: { overwrite: boolean }): void;
  write(bytes: Uint8Array): void;
}
interface FsLike {
  File: new (directory: unknown, name: string) => CacheFile;
  Paths: { cache: unknown };
}

let nativeAudio: NativeAudio | null | undefined;
let fsMod: FsLike | null | undefined;

async function load(): Promise<void> {
  if (nativeAudio !== undefined && fsMod !== undefined) return;
  try {
    // @ts-ignore optional dependency — install expo-audio for native sound
    nativeAudio = await import("expo-audio");
  } catch {
    nativeAudio = null;
  }
  try {
    // @ts-ignore optional dependency — install expo-file-system for native sound
    fsMod = await import("expo-file-system");
  } catch {
    fsMod = null;
  }
}

function encodeWav(notes: Note[]): Uint8Array {
  const sampleRate = 44100;
  const total = Math.max(...notes.map((n) => n.start + n.dur)) + 0.03;
  const len = Math.max(1, Math.ceil(total * sampleRate));
  const samples = new Int16Array(len);
  for (const n of notes) {
    const f = n.freq;
    const type = n.type;
    const peak = n.gain * 32767;
    const s0 = Math.min(len - 1, Math.floor(n.start * sampleRate));
    const s1 = Math.min(len, Math.floor((n.start + n.dur) * sampleRate));
    const attack = 0.008;
    for (let i = s0; i < s1; i++) {
      const t = (i - s0) / sampleRate;
      const env = Math.min(1, t / attack) * Math.max(0, 1 - (t - attack) / (n.dur - attack || 1));
      const ph = 2 * Math.PI * f * t;
      let v: number;
      switch (type) {
        case "square":
          v = Math.sin(ph) >= 0 ? 1 : -1;
          break;
        case "sawtooth":
          v = 2 * ((f * t) % 1) - 1;
          break;
        case "triangle":
          v = 2 * Math.abs(2 * ((f * t) % 1) - 1) - 1;
          break;
        default:
          v = Math.sin(ph);
      }
      samples[i] = Math.max(-32768, Math.min(32767, Math.round(v * peak * env)));
    }
  }
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let off = 44;
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(off, samples[i], true);
    off += 2;
  }
  return new Uint8Array(buffer);
}

const cache: Partial<Record<FeedbackName, string>> = {};

export function playSound(name: FeedbackName): void {
  void (async () => {
    await load();
    if (!nativeAudio || !fsMod) return;
    try {
      let uri = cache[name];
      if (!uri) {
        const file = new fsMod.File(fsMod.Paths.cache, `fx-${name}.wav`);
        file.create({ overwrite: true });
        file.write(encodeWav(RECIPES[name]));
        uri = file.uri;
        cache[name] = uri;
      }
      const player = nativeAudio.createAudioPlayer(uri);
      let timer: ReturnType<typeof setTimeout>;
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        clearTimeout(timer);
        listener.remove();
        player.remove();
      };
      const listener = player.addListener("playbackStatusUpdate", (status) => {
        if (status.didJustFinish) release();
      });
      // Also release on interrupted playback so short UI tones cannot leak players.
      timer = setTimeout(release, 5000);
      try { player.play(); } catch { release(); }
    } catch {
      // Sound must never interrupt the call or a privacy action.
    }
  })();
}
