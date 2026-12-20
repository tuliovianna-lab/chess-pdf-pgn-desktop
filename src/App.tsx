import { FilePlus2, FolderPlus, Settings2 } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { BookList } from "@/components/BookList";
import { CloseDialog } from "@/components/CloseDialog";
import { EmptyState } from "@/components/EmptyState";
import { Footer } from "@/components/Footer";
import { Notices } from "@/components/Notices";
import { Settings } from "@/components/Settings";
import { Tip } from "@/components/Tip";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TextProvider, useText } from "@/i18n";
import { useModel } from "@/lib/model";
import { useTheme } from "@/lib/theme";

/** `dropping` is true while files are held over the window. */
export default function App({ dropping = false }: { dropping?: boolean }) {
  const { settings } = useModel();
  useTheme(settings.theme);
  useEffect(() => {
    document.documentElement.lang = settings.lang;
  }, [settings.lang]);
  return (
    <TextProvider lang={settings.lang}>
      <TooltipProvider delayDuration={400}>
        <Window dropping={dropping} />
        <CloseDialog />
      </TooltipProvider>
    </TextProvider>
  );
}

function Window({ dropping }: { dropping: boolean }) {
  const { books } = useModel();
  const [inSettings, setInSettings] = useState(false);
  const [returned, setReturned] = useState(false);
  useShortcuts();
  // what is dropped goes to the list, so show it
  if (dropping && inSettings) setInSettings(false);
  if (inSettings) return <Settings onBack={() => setInSettings(false)} />;
  const empty = books.length === 0;
  return (
    <div className="relative flex h-screen flex-col">
      <Toolbar
        empty={empty}
        focusSettings={returned}
        onSettings={() => {
          setInSettings(true);
          setReturned(true);
        }}
      />
      <Notices />
      {empty ? <EmptyState /> : <BookList />}
      {!empty && <Footer />}
      {dropping && <DropHere />}
    </div>
  );
}

/** Ctrl+O chooses PDFs and Ctrl+Shift+O a folder, unless a question is open. */
function useShortcuts() {
  const { addFiles, addFolder } = useModel();
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (!event.ctrlKey || event.altKey || event.repeat || event.key.toLowerCase() !== "o") return;
      event.preventDefault();
      if (document.querySelector('[role="dialog"]')) return;
      if (event.shiftKey) addFolder();
      else addFiles();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [addFiles, addFolder]);
}

type ToolbarProps = { empty: boolean; focusSettings: boolean; onSettings: () => void };

function Toolbar({ empty, focusSettings, onSettings }: ToolbarProps) {
  const t = useText();
  const { addFiles, addFolder } = useModel();
  const add = (icon: ReactNode, text: string, keys: string, action: () => void) => (
    <Tip text={keys}>
      <Button variant="ghost" onClick={action}>
        {icon}
        {text}
      </Button>
    </Tip>
  );
  return (
    <header className="flex h-12 shrink-0 items-center gap-1 px-3">
      {!empty && add(<FilePlus2 />, t("add.files"), "Ctrl+O", addFiles)}
      {!empty && add(<FolderPlus />, t("add.folder"), "Ctrl+Shift+O", addFolder)}
      <Tip text={t("settings.open")}>
        <Button autoFocus={focusSettings} variant="ghost" size="icon" className="ml-auto" aria-label={t("settings.open")} onClick={onSettings}>
          <Settings2 />
        </Button>
      </Tip>
    </header>
  );
}

function DropHere() {
  const t = useText();
  return (
    <div className="absolute inset-0 z-40 bg-background/90 p-4">
      <div className="flex h-full items-center justify-center rounded-xl border-2 border-dashed border-primary bg-accent">
        <p className="text-xl font-medium text-primary">{t("add.drop")}</p>
      </div>
    </div>
  );
}
