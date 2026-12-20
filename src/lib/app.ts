/** The real app behind the screens: the books, the round that converts them, and what each button does. */
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { open } from "@tauri-apps/plugin-dialog";
import { type Book, fileName, isWaiting, isWorking, type Status } from "./books";
import * as rust from "./commands";
import type { AppModel, Notice } from "./model";
import { keepSettings, readSettings } from "./settings";

type State = Pick<AppModel, "books" | "running" | "notices" | "settings" | "versions" | "closing">;

const listeners = new Set<() => void>();
let nextId = 1;
/** Each time that "Convert" is pressed. A round goes on while it is the last one. */
let round = 0;
/**
 * Each book that is converted, so that "stop" stops that one and not the next. They only grow, even if the window is
 * loaded again while the Rust side goes on: that is why they start from the clock.
 */
let run = Date.now();
/** Leaves the book being converted at once, without waiting for the page that is being read. */
let leave: (() => void) | null = null;
/** PDFs in the subfolders of what was added last. */
let deeper: string[] = [];
let toldNoGraphics = false;

// ---- the books ----

function set(part: Partial<State>) {
  model = { ...model, ...part };
  for (const listener of listeners) listener();
}

const edit = (id: number, part: Partial<Book>) =>
  set({ books: model.books.map((b) => (b.id === id ? { ...b, ...part } : b)) });
const setStatus = (id: number, status: Status) => edit(id, { status });
const find = (id: number) => model.books.find((b) => b.id === id);

const without = (kind: Notice["kind"]) => model.notices.filter((n) => n.kind !== kind);
const tell = (notice: Notice) => set({ notices: [...without(notice.kind), notice] });

const asStatus = (there: boolean): Status => ({ kind: there ? "exists" : "waiting" });

async function add(pdfs: string[]) {
  const known = new Map(model.books.map((b) => [b.path.toLowerCase(), b]));
  // adding again a book that did not work is asking for another try
  for (const path of pdfs) {
    const book = known.get(path.toLowerCase());
    if (book && ["failed", "stopped", "empty"].includes(book.status.kind)) setStatus(book.id, { kind: "waiting" });
  }
  const fresh = pdfs.filter((path) => !known.has(path.toLowerCase()));
  const there = await rust.alreadyConverted(fresh, model.settings.folder);
  const more = fresh.map((path, i): Book => {
    const title = fileName(path).replace(/\.pdf$/i, "");
    return { id: nextId++, path, title, author: "", status: asStatus(there[i]) };
  });
  set({ books: [...model.books, ...more] });
}

/** Files and folders, dropped or chosen. */
async function addPaths(paths: string[]) {
  const found = await rust.findBooks(paths);
  deeper = found.deeper;
  set({ notices: without("no_pdf").filter((n) => n.kind !== "subfolders") });
  const all = model.settings.subfolders;
  const pdfs = all ? [...found.pdfs, ...deeper] : found.pdfs;
  if (pdfs.length === 0 && deeper.length === 0) return tell({ kind: "no_pdf" });
  if (!all && deeper.length > 0) tell({ kind: "subfolders", count: deeper.length });
  await add(pdfs);
}

/** In another folder, other books may be the ones already converted. */
async function checkAgain() {
  const books = model.books.filter((b) => !b.again && (b.status.kind === "waiting" || b.status.kind === "exists"));
  const { folder } = model.settings;
  const there = await rust.alreadyConverted(books.map((b) => b.path), folder);
  if (folder !== model.settings.folder) return;
  books.forEach((book, i) => {
    const kind = find(book.id)?.status.kind;
    if (kind === "waiting" || kind === "exists") setStatus(book.id, asStatus(there[i]));
  });
}

// ---- the conversion ----

async function start() {
  if (model.running) return;
  const mine = ++round;
  set({ running: true });
  const { folder } = model.settings;
  if (folder !== null && !(await rust.canWrite(folder))) {
    set({ running: false });
    return tell({ kind: "folder_refused", folder });
  }
  while (mine === round) {
    const book = model.books.find(isWaiting);
    if (!book) return set({ running: false });
    setStatus(book.id, await convert(book));
  }
}

function convert({ id, path, title, author }: Book): Promise<Status> {
  const { folder, saveList, lang, device } = model.settings;
  const request = {
    run: ++run,
    pdf: path,
    title,
    author,
    folder,
    list: saveList,
    portuguese: lang === "pt-BR",
    processor: device === "processor",
  };
  setStatus(id, { kind: "opening" });
  return new Promise((resolve) => {
    let over = false;
    const finish = (status: Status) => {
      over = true;
      resolve(status);
    };
    leave = () => {
      rust.stopBook(request.run);
      finish({ kind: "stopped" });
    };
    const timeLeft = estimate();
    const progress = ({ done, total, noGraphics }: rust.Progress) => {
      if (over) return;
      setStatus(id, { kind: "reading", done, total, secondsLeft: timeLeft(done, total) });
      if (noGraphics && !toldNoGraphics) {
        toldNoGraphics = true;
        tell({ kind: "no_graphics" });
      }
    };
    rust
      .convertBook(request, progress)
      .catch((error): Status => ({ kind: "failed", problem: "unexpected", detail: String(error) }))
      .then(finish);
  });
}

/** From the speed since the first pages were ready: before them, the engine is still warming up. */
function estimate() {
  let first: { done: number; at: number } | null = null;
  return (done: number, total: number) => {
    const now = performance.now();
    if (done === 0) return null;
    if (!first) {
      first = { done, at: now };
      return null;
    }
    return ((now - first.at) / (done - first.done) / 1000) * (total - done);
  };
}

function stop() {
  round++;
  leave?.();
  set({ running: false, books: model.books.map((b) => (isWorking(b) ? { ...b, status: { kind: "stopped" } } : b)) });
}

// ---- what the window can ask for ----

async function show(path: string | null | undefined, folder = false) {
  if (path && !(await rust.openFile(path, folder))) tell({ kind: "file_gone" });
}

function pgnOf(id: number): string | undefined {
  const status = find(id)?.status;
  return status?.kind === "done" ? status.pgn : undefined;
}

/** The PGN that was already there when the book was added. */
function existing(id: number): string | undefined {
  const book = find(id);
  if (!book) return undefined;
  const beside = book.path.replace(/\.pdf$/i, ".pgn");
  const { folder } = model.settings;
  return folder === null ? beside : `${folder.replace(/\\$/, "")}\\${fileName(beside)}`;
}

let model: AppModel = {
  books: [],
  running: false,
  notices: [],
  closing: false,
  settings: readSettings(),
  versions: { app: "", engine: "" },
  async addFiles() {
    const paths = await open({ multiple: true, filters: [{ name: "PDF", extensions: ["pdf"] }] });
    if (paths) await addPaths(paths);
  },
  async addFolder() {
    const path = await open({ directory: true });
    if (path) await addPaths([path]);
  },
  async includeSubfolders() {
    set({ notices: without("subfolders") });
    await add(deeper);
  },
  dismiss: (notice) => set({ notices: without(notice.kind) }),
  rename: (id, title, author) => edit(id, { title, author }),
  remove: (id) => set({ books: model.books.filter((b) => b.id !== id) }),
  clear: () => set({ books: [], notices: [] }),
  again: (id) => edit(id, { status: { kind: "waiting" }, again: true }),
  start,
  stop,
  skip: () => leave?.(),
  openPgn: (id) => show(pgnOf(id)),
  openList(id) {
    const status = find(id)?.status;
    if (status?.kind === "done") show(status.list);
  },
  openFolder: (id) => show(pgnOf(id) ?? existing(id), true),
  openLink: rust.openLink,
  openLicences: rust.openLicences,
  async chooseFolder() {
    const folder = await open({ directory: true });
    if (folder) model.change({ folder });
  },
  change(part) {
    const settings = { ...model.settings, ...part };
    keepSettings(settings);
    set({ settings });
    if ("folder" in part) {
      set({ notices: without("folder_refused") });
      checkAgain();
    }
  },
  answerClose(leaving) {
    set({ closing: false });
    if (leaving) getCurrentWindow().destroy();
  },
};

export const getModel = () => model;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** When the window opens. Answers how to undo it. */
export function connect(onDropping: (dropping: boolean) => void): () => void {
  // what a window loaded again left behind
  if (!model.running) rust.stopBook(run);
  rust.getVersions().then((versions) => set({ versions }));
  const listening = [
    getCurrentWebview().onDragDropEvent(({ payload }) => {
      onDropping(payload.type === "enter" || payload.type === "over");
      if (payload.type === "drop") addPaths(payload.paths);
    }),
    getCurrentWindow().onCloseRequested((event) => {
      if (!model.running) return;
      event.preventDefault();
      set({ closing: true });
    }),
  ];
  return () => {
    for (const one of listening) one.then((off) => off());
  };
}
