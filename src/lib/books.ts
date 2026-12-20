/** What the window shows. The engine and the files are behind `AppModel`: see `model.ts`. */

export type Problem = "password" | "damaged" | "missing" | "folder" | "space" | "unexpected";

/** Something to check by hand. `topic` comes from the engine, already in the language of the window. */
export type Note = { page: number; topic: string; text: string };

export type Status =
  | { kind: "waiting" }
  /** The PGN is already there, so the book is only converted if the person asks. */
  | { kind: "exists" }
  /** The engine is starting or the PDF is being opened: there is no number to show yet. */
  | { kind: "opening" }
  | { kind: "reading"; done: number; total: number; secondsLeft: number | null }
  | { kind: "done"; games: number; moves: number; notes: Note[]; pgn: string }
  | { kind: "empty" }
  | { kind: "stopped" }
  | { kind: "failed"; problem: Problem };

export type Book = { id: number; file: string; folder: string; title: string; author: string; status: Status };

export const isWorking = (book: Book) => book.status.kind === "opening" || book.status.kind === "reading";
export const isWaiting = (book: Book) => book.status.kind === "waiting";
