import { useEffect } from "react";
import type { Theme } from "./model";

/** Puts the class `dark` in the page, following Windows when that is the choice. */
export function useTheme(theme: Theme) {
  useEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && system.matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    system.addEventListener("change", apply);
    return () => system.removeEventListener("change", apply);
  }, [theme]);
}
