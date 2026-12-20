import { type DragEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import App from "@/App";
import { type Book, isWaiting, isWorking, type Status } from "@/lib/books";
import { type AppModel, type Lang, ModelContext, type Notice, type Settings } from "@/lib/model";
import { book, done, five, notes, type Scene, type SceneName, scene } from "./scenes";

/** What the bench asks from the window inside the frame. */
export type Remote = { show(name: SceneName): void; change(settings: Partial<Settings>): void };
declare global {
  interface Window {
    prototype?: Remote;
  }
}

const PAGES = 128;
const first: Settings = { lang: "pt-BR", theme: "light", folder: null, subfolders: false, saveList: true, device: "best" };

const without = (scene: Scene, kind: Notice["kind"]) => (scene.notices ?? []).filter((n) => n.kind !== kind);
const stopped = (b: Book): Book => (isWorking(b) ? { ...b, status: { kind: "stopped" } } : b);
const inLanguage = (b: Book, lang: Lang): Book =>
  b.status.kind === "done" ? { ...b, status: { ...b.status, notes: notes(lang, b.status.notes.length) } } : b;

/** The app with an engine that only pretends. Every button does something, so that the flow can be tried. */
export function FakeApp() {
  const [settings, setSettings] = useState(first);
  const [now, setNow] = useState<Scene>({ books: [] });
  // a scene stands still until someone presses a button that makes time pass
  const [moving, setMoving] = useState(false);
  const [dropping, setDropping] = useState(false);
  const lang = useRef(settings.lang);
  lang.current = settings.lang;

  const edit = useCallback((part: (scene: Scene) => Partial<Scene>) => setNow((s) => ({ ...s, ...part(s) })), []);
  const change = useCallback(
    (part: Partial<Settings>) => {
      setSettings((s) => ({ ...s, ...part }));
      const chosen = part.lang;
      // the notes come from the engine in the language of the window
      if (chosen) edit((s) => ({ books: s.books.map((b) => inLanguage(b, chosen)) }));
      if ("folder" in part) edit((s) => ({ notices: without(s, "folder_refused") }));
    },
    [edit],
  );

  useEffect(() => {
    window.prototype = {
      change,
      show(name) {
        const next = scene(name, lang.current);
        setMoving(false);
        setNow(next);
        setDropping(next.dropping ?? false);
        setSettings((s) => ({ ...s, folder: next.folder ?? null }));
      },
    };
    window.parent.postMessage("ready", location.origin);
  }, [change]);

  useClock(now, moving, lang, edit);

  const model = useMemo<AppModel>(() => {
    const one = (id: number, part: Partial<Book>) => edit((s) => ({ books: s.books.map((b) => (b.id === id ? { ...b, ...part } : b)) }));
    const add = (more: Book[]) => edit((s) => ({ books: [...s.books, ...more] }));
    const pretend = (what: string) => () => console.info(`prototype: ${what}`);
    return {
      books: now.books,
      running: now.running ?? false,
      notices: now.notices ?? [],
      closing: now.closing ?? false,
      settings,
      versions: { app: "0.1.0", engine: "0.4.0" },
      change,
      addFiles: () => add(five().slice(0, 3)),
      addFolder: () => {
        add(five().map((b, i) => (i === 1 ? { ...b, status: { kind: "exists" } } : b)));
        if (!settings.subfolders) edit((s) => ({ notices: [...without(s, "subfolders"), { kind: "subfolders", count: 7 }] }));
      },
      includeSubfolders: () => {
        add(Array.from({ length: 7 }, (_, i) => book(`Pocket Openings ${i + 1}`, "")));
        edit((s) => ({ notices: without(s, "subfolders") }));
      },
      dismiss: (notice) => edit((s) => ({ notices: without(s, notice.kind) })),
      rename: (id, title, author) => one(id, { title, author }),
      remove: (id) => edit((s) => ({ books: s.books.filter((b) => b.id !== id) })),
      clear: () => edit(() => ({ books: [], notices: [] })),
      again: (id) => one(id, { status: { kind: "waiting" } }),
      start: () => {
        setMoving(true);
        edit(() => ({ running: true }));
      },
      stop: () => edit((s) => ({ running: false, books: s.books.map(stopped) })),
      skip: () => {
        setMoving(true);
        edit((s) => ({ books: s.books.map(stopped) }));
      },
      openPgn: pretend("opens the PGN in the chess program"),
      openList: pretend("opens the list as a file"),
      openFolder: pretend("shows the file in the Explorer"),
      openLink: pretend("opens a page in the browser"),
      chooseFolder: () => change({ folder: "D:\\Xadrez\\PGN" }),
      answerClose: (leave) => edit(() => (leave ? { books: [], running: false, closing: false } : { closing: false })),
    };
  }, [now, settings, change, edit]);

  const hold = (on: boolean) => (event: DragEvent) => {
    event.preventDefault();
    setDropping(on);
  };
  const drop = (event: DragEvent) => {
    hold(false)(event);
    const names = [...event.dataTransfer.files].map((f) => f.name).filter((n) => /\.pdf$/i.test(n));
    const more = names.map((n) => book(n.replace(/\.pdf$/i, ""), "", undefined, n));
    edit((s) => (more.length > 0 ? { books: [...s.books, ...more] } : { notices: [{ kind: "no_pdf" }] }));
  };
  return (
    <ModelContext value={model}>
      <div onDragOver={hold(true)} onDragLeave={hold(false)} onDrop={drop}>
        <App dropping={dropping} />
      </div>
    </ModelContext>
  );
}

/** Makes the books advance while something is being converted. */
function useClock(now: Scene, moving: boolean, lang: { current: Lang }, edit: (part: (scene: Scene) => Partial<Scene>) => void) {
  useEffect(() => {
    if (!now.running || !moving) return;
    const current = now.books.find(isWorking) ?? now.books.find(isWaiting);
    const timer = setTimeout(
      () => {
        if (!current) return edit(() => ({ running: false }));
        const status = forward(current.status, lang.current);
        edit((s) => ({ books: s.books.map((b) => (b.id === current.id ? { ...b, status } : b)) }));
      },
      current?.status.kind === "opening" ? 1500 : 350,
    );
    return () => clearTimeout(timer);
  }, [now, moving, lang, edit]);
}

function forward(status: Status, lang: Lang): Status {
  if (status.kind === "waiting") return { kind: "opening" };
  if (status.kind !== "reading") return { kind: "reading", done: 0, total: PAGES, secondsLeft: null };
  if (status.done === status.total) return done(lang, 42, 2975, 6);
  const ready = Math.min(status.done + 16, status.total);
  return { ...status, done: ready, secondsLeft: Math.round((status.total - ready) / 1.5) };
}
