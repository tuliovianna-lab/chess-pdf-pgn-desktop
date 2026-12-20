/** Invented books, in every situation that the window has to show. */
import type { Book, Note, Status } from "@/lib/books";
import type { Lang, Notice } from "@/lib/model";

export type SceneName =
  | "empty"
  | "dropping"
  | "list"
  | "folder"
  | "opening"
  | "working"
  | "slow"
  | "done"
  | "problems"
  | "refused"
  | "closing";
export type Scene = { books: Book[]; running?: boolean; notices?: Notice[]; folder?: string; dropping?: boolean; closing?: boolean };

let next = 1;

export function book(title: string, author: string, status: Status = { kind: "waiting" }, file = `${title}.pdf`): Book {
  return { id: next++, file, folder: "D:\\Livros\\Xadrez", title, author, status };
}

const topics: Record<Lang, string[]> = {
  en: ["Move left in the text", "Missing move, deduced", "Diagram without a place", "Words lost", "Move number corrected"],
  "pt-BR": ["Lance que ficou no texto", "Lance que faltava, deduzido", "Diagrama sem lugar", "Palavras perdidas", "Número de lance corrigido"],
};
const samples: [page: number, topic: number, text: string][] = [
  [23, 0, "17...Rfe8 18.Qh5"],
  [41, 1, "22.Kg2"],
  [41, 0, "23...c4 24.Bxh7"],
  [58, 2, "r4rk1/pp3ppp/2n5/8/8/2N5/PP3PPP/R4RK1"],
  [77, 3, "the kn ght returns to"],
  [112, 4, "31.Rd7"],
  [140, 0, "40.a5 b5"],
];

export const notes = (lang: Lang, count: number): Note[] =>
  Array.from({ length: count }, (_, i) => {
    const [page, topic, text] = samples[i % samples.length];
    return { page: page + 150 * Math.floor(i / samples.length), topic: topics[lang][topic], text };
  });

export const done = (lang: Lang, games: number, moves: number, check: number): Status => ({
  kind: "done",
  games,
  moves,
  notes: notes(lang, check),
  pgn: "book.pgn",
});

export const five = () => [
  book("Endgames by the Lake", "Ilse Varnholt"),
  book("The Patient Rook", "Tomas Orlec"),
  book("quiet_moves_2nd_ed_scan", ""),
  book("Sacrifices on h7 and Other Mistakes", "M. Adeyinka-Bloom"),
  book("A Queen's Gambit Notebook", "Rosalind Teague"),
];

export function scene(name: SceneName, lang: Lang): Scene {
  const books = five();
  const put = (...all: (Status | undefined)[]) => books.map((b, i) => ({ ...b, status: all[i] ?? b.status }));
  const reading = (ready: number, total: number, secondsLeft: number): Status => ({ kind: "reading", done: ready, total, secondsLeft });
  const first = done(lang, 64, 4218, 12);
  switch (name) {
    case "empty":
      return { books: [] };
    case "dropping":
      return { books: books.slice(0, 2), dropping: true };
    case "list":
      return { books: books.slice(0, 3) };
    case "folder":
      return { books: put(undefined, { kind: "exists" }), notices: [{ kind: "subfolders", count: 7 }] };
    case "opening":
      return { books: put({ kind: "opening" }), running: true };
    case "working":
      return { books: put(first, reading(96, 496, 118)), running: true };
    case "slow":
      return { books: put(reading(31, 312, 1124)), running: true, notices: [{ kind: "no_graphics" }] };
    case "done":
      return { books: put(first, done(lang, 38, 2410, 0), done(lang, 112, 8904, 31), done(lang, 1, 87, 1), done(lang, 27, 1966, 5)) };
    case "problems": {
      const all = put(first, { kind: "failed", problem: "password" }, { kind: "failed", problem: "damaged" }, { kind: "empty" }, { kind: "stopped" });
      return { books: [...all, book("Knights Before Breakfast", "", { kind: "failed", problem: "missing" })] };
    }
    case "refused": {
      const folder = "C:\\Windows\\System32";
      return { books: books.slice(0, 3), folder, notices: [{ kind: "folder_refused", folder }] };
    }
    case "closing":
      return { books: put(first, reading(96, 496, 118)), running: true, closing: true };
  }
}
