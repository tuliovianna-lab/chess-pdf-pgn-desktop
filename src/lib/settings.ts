/** The choices of the person, kept in this computer. */
import type { Settings } from "./model";

const KEY = "settings";

const first = (): Settings => ({
  lang: navigator.language.toLowerCase().startsWith("pt") ? "pt-BR" : "en",
  theme: "system",
  folder: null,
  subfolders: false,
  saveList: true,
  device: "best",
});

export function readSettings(): Settings {
  try {
    return { ...first(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return first();
  }
}

export const keepSettings = (settings: Settings) => localStorage.setItem(KEY, JSON.stringify(settings));
