/** What the window shows. The engine and the files are behind `AppModel`: see `model.ts`. */

import type { Lang } from "./model";

export type Problem = "password" | "damaged" | "missing" | "blocked" | "folder" | "space" | "engine" | "unexpected";

/** Something to check by hand. The names of the topics come from the engine. */
export type Note = { page: number; topic: Record<Lang, string>; text: string };

export type Status =
  | { kind: "waiting" }
  /** The PGN is already there, so the book is only converted if the person asks. */
  | { kind: "exists" }
  /** The engine is starting or the PDF is being opened: there is no number to show yet. */
  | { kind: "opening" }
  | { kind: "reading"; done: number; total: number; secondsLeft: number | null }
  | { kind: "done"; games: number; moves: number; notes: Note[]; pgn: string; list: string | null }
  | { kind: "empty" }
  | { kind: "stopped" }
  | { kind: "failed"; problem: Problem; detail?: string | null };

export type Book = {
  id: number;
  path: string;
  title: string;
  author: string;
  status: Status;
  /** The person wants another PGN, even with one already there. */
  again?: boolean;
};

export const fileName = (path: string) => path.slice(path.lastIndexOf("\\") + 1);

export const isWorking = (book: Book) => book.status.kind === "opening" || book.status.kind === "reading";
export const isWaiting = (book: Book) => book.status.kind === "waiting";
