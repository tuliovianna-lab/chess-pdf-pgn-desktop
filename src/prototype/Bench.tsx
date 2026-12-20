import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import type { Lang, Theme } from "@/lib/model";
import type { SceneName } from "./scenes";

const scenes: [SceneName, string][] = [
  ["empty", "Vazia"],
  ["dropping", "Arrastando arquivos"],
  ["list", "Livros na lista"],
  ["folder", "Pasta inteira"],
  ["opening", "Abrindo o livro"],
  ["working", "Convertendo"],
  ["slow", "Sem placa de vídeo"],
  ["done", "Tudo pronto"],
  ["problems", "Com problemas"],
  ["refused", "Pasta proibida"],
  ["closing", "Fechar no meio"],
];
const sizes: Record<string, [number, number]> = { Normal: [960, 680], Mínima: [640, 480] };

/** Only for us: chooses the scene shown in the window. Not part of the app. */
export function Bench() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [name, setName] = useState<SceneName>("empty");
  const [lang, setLang] = useState<Lang>("pt-BR");
  const [theme, setTheme] = useState<Theme>("light");
  const [size, setSize] = useState("Normal");
  const [ready, setReady] = useState(0);
  const [room, setRoom] = useState(window.innerWidth);
  const remote = () => frame.current?.contentWindow?.prototype;

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.data === "ready") setReady((n) => n + 1);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);
  useEffect(() => {
    const measure = () => setRoom(window.innerWidth);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useEffect(() => {
    if (ready) remote()?.change({ lang, theme });
  }, [ready, lang, theme]);

  const show = (chosen: SceneName) => {
    setName(chosen);
    remote()?.show(chosen);
  };
  const button = (text: string, on: boolean, action: () => void) => (
    <button
      key={text}
      type="button"
      aria-pressed={on}
      onClick={action}
      className={cn("rounded-md px-2.5 py-1 text-left outline-none focus-visible:ring-2", on ? "bg-white text-black" : "text-neutral-300 hover:bg-white/10")}
    >
      {text}
    </button>
  );
  const [width, height] = sizes[size];
  // the panel and the margins take 260 pixels; a narrow screen shrinks the window to fit
  const zoom = Math.min(1, Math.max(0.4, (room - 260) / width));
  return (
    <div className="flex min-h-screen items-start gap-6 bg-neutral-800 p-5 text-neutral-200">
      <nav className="w-44 shrink-0 space-y-4 text-sm">
        <p className="text-neutral-400">Protótipo com livros inventados. Este painel não faz parte do programa.</p>
        <div className="grid gap-0.5">{scenes.map(([key, text]) => button(text, key === name, () => show(key)))}</div>
        <div className="flex gap-0.5">
          {button("Português", lang === "pt-BR", () => setLang("pt-BR"))}
          {button("English", lang === "en", () => setLang("en"))}
        </div>
        <div className="flex gap-0.5">
          {button("Claro", theme === "light", () => setTheme("light"))}
          {button("Escuro", theme === "dark", () => setTheme("dark"))}
        </div>
        <div className="flex gap-0.5">{Object.keys(sizes).map((key) => button(key, key === size, () => setSize(key)))}</div>
      </nav>
      <div className="shrink-0 overflow-hidden rounded-lg shadow-2xl" style={{ width, zoom }}>
        <div className="flex h-8 items-center justify-between bg-neutral-200 pl-3 text-xs text-neutral-900">
          Chess PDF to PGN
          <button type="button" aria-label="Fechar" className="h-full px-4 hover:bg-red-600 hover:text-white" onClick={() => show("closing")}>
            ✕
          </button>
        </div>
        <iframe ref={frame} title="Chess PDF to PGN" src="/prototype.html?app" style={{ width, height }} className="block" />
      </div>
    </div>
  );
}
