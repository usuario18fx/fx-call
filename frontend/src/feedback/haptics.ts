import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

import type { FeedbackName } from "./types";

// Vibration patterns for the Web Vibration API (mostly Android Chrome).
const WEB_PATTERN: Partial<Record<FeedbackName, number | number[]>> = {
  tap: 8,
  toggleOn: 12,
  toggleOff: 12,
  join: [14, 40, 20],
  leave: [24, 60, 36],
  connect: 16,
  reconnecting: [10, 30, 10],
  messageIn: 14,
  messageOut: 8,
  warning: [30, 50, 30],
  error: [40, 30, 40, 30, 40],
  success: [12, 30, 18],
  security: [26, 40, 26],
};

export async function vibrate(name: FeedbackName): Promise<void> {
  if (Platform.OS === "web") {
    const nav = (globalThis as any).navigator;
    if (nav && typeof nav.vibrate === "function") {
      try {
        nav.vibrate(WEB_PATTERN[name] ?? 10);
      } catch {
        // ignore
      }
    }
    return;
  }

  try {
    switch (name) {
      case "error":
      case "warning":
      case "security":
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case "success":
      case "join":
      case "connect":
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case "leave":
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case "messageIn":
      case "messageOut":
      case "reconnecting":
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      default:
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // haptics unavailable (e.g. unsupported platform) — safe to ignore
  }
}
