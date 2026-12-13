import { playTone } from "./audio-context";

export type ToastSound = "success" | "error" | "info" | "none";

export function playToastSound(type: ToastSound) {
  if (type === "success") playTone(660, 0.09, 0.035);
  if (type === "error") playTone(220, 0.12, 0.035);
  if (type === "info") playTone(440, 0.07, 0.025);
}
