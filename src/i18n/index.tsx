import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { Lang } from "@/lib/model";
import { type Dict, en } from "./en";
import { ptBR } from "./pt-BR";

type Keys<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Keys<T[K], `${P}${K}.`>;
}[keyof T & string];
export type Key = Keys<Dict>;
type Values = Record<string, string | number>;

const dictionaries: Record<Lang, Dict> = { en, "pt-BR": ptBR };

function find(dictionary: Dict, key: string): string | undefined {
  const [group = "", name = ""] = key.split(".");
  return (dictionary as Record<string, Record<string, string>>)[group]?.[name];
}

/** With `n` equal to 1, the text of `<key>_one` is used when there is one. Numbers follow the language. */
export function translate(lang: Lang, key: Key, values: Values = {}): string {
  const dictionary = dictionaries[lang];
  const text = (values.n === 1 ? find(dictionary, `${key}_one`) : undefined) ?? find(dictionary, key) ?? key;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name];
    return typeof value === "number" ? value.toLocaleString(lang) : (value ?? whole);
  });
}

type Translate = (key: Key, values?: Values) => string;
const TextContext = createContext<Translate>((key) => key);

export function TextProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const t = useMemo<Translate>(() => (key, values) => translate(lang, key, values), [lang]);
  return <TextContext value={t}>{children}</TextContext>;
}

export const useText = () => useContext(TextContext);
