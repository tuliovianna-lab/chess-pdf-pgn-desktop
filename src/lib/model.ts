import { createContext, useContext } from "react";
import type { Book } from "./books";

export type Lang = "en" | "pt-BR";
export type Theme = "system" | "light" | "dark";

export type Settings = {
  lang: Lang;
  theme: Theme;
  /** Where the PGN goes. `null` is beside each PDF. */
  folder: string | null;
  subfolders: boolean;
  /** Also writes the list of what to check. */
  saveList: boolean;
  device: "best" | "processor";
};

/** Something to say above the list. */
export type Notice =
  | { kind: "no_pdf" }
  | { kind: "subfolders"; count: number }
  | { kind: "no_graphics" }
  | { kind: "folder_refused"; folder: string }
  | { kind: "file_gone" };

/** Everything the window shows and can ask for. The app and the prototype each have their own. */
export type AppModel = {
  books: Book[];
  running: boolean;
  notices: Notice[];
  settings: Settings;
  versions: { app: string; engine: string };
  closing: boolean;
  addFiles(): void;
  addFolder(): void;
  includeSubfolders(): void;
  dismiss(notice: Notice): void;
  rename(id: number, title: string, author: string): void;
  remove(id: number): void;
  clear(): void;
  again(id: number): void;
  start(): void;
  stop(): void;
  skip(): void;
  openPgn(id: number): void;
  openList(id: number): void;
  openFolder(id: number): void;
  openLink(url: string): void;
  openLicences(): void;
  chooseFolder(): void;
  change(settings: Partial<Settings>): void;
  answerClose(leave: boolean): void;
};

export const ModelContext = createContext<AppModel | null>(null);

export function useModel(): AppModel {
  const model = useContext(ModelContext);
  if (!model) throw new Error("useModel outside of its provider");
  return model;
}
