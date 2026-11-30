export type FeedbackName =
  | "tap"
  | "toggleOn"
  | "toggleOff"
  | "join"
  | "leave"
  | "connect"
  | "reconnecting"
  | "messageIn"
  | "messageOut"
  | "warning"
  | "error"
  | "success"
  | "security";

export type Note = {
  freq: number;
  start: number;
  dur: number;
  type: "sine" | "square" | "sawtooth" | "triangle";
  gain: number;
};

export type FeedbackPrefs = {
  sound: boolean;
  haptic: boolean;
};
