import type { useText } from "@/i18n";

/** Rounded on purpose: an exact number that jumps around is worse than an honest guess. */
export function timeLeft(t: ReturnType<typeof useText>, seconds: number): string {
  if (seconds < 60) return t("left.soon");
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t("left.minutes", { n: minutes });
  const rounded = Math.round(minutes / 5) * 5;
  return t("left.hours", { h: Math.floor(rounded / 60), m: rounded % 60 });
}
