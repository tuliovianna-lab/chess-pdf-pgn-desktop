/** What the Rust side can do. The same names are in `src-tauri/src/commands.rs`. */
import { Channel, invoke } from "@tauri-apps/api/core";
import type { Status } from "./books";

export type Request = {
  run: number;
  pdf: string;
  title: string;
  author: string;
  folder: string | null;
  list: boolean;
  portuguese: boolean;
  processor: boolean;
};
export type Progress = { done: number; total: number; noGraphics: boolean };

export const convertBook = (request: Request, onProgress: (progress: Progress) => void) =>
  invoke<Status>("convert_book", { request, progress: new Channel(onProgress) });
export const stopBook = (run: number) => invoke("stop_book", { run });
export const findBooks = (paths: string[]) => invoke<{ pdfs: string[]; deeper: string[] }>("find_books", { paths });
export const alreadyConverted = (pdfs: string[], folder: string | null) =>
  invoke<boolean[]>("already_converted", { pdfs, folder });
export const canWrite = (folder: string) => invoke<boolean>("can_write", { folder });
export const openFile = (path: string, show = false) => invoke<boolean>("open_file", { path, show });
export const openLink = (url: string) => invoke("open_link", { url });
export const openLicences = () => invoke("open_licences");
export const getVersions = () => invoke<{ app: string; engine: string }>("versions");
