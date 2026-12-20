import { Play, Square } from "lucide-react";
import { FolderSelect } from "@/components/FolderSelect";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n";
import { isWaiting, isWorking } from "@/lib/books";
import { useModel } from "@/lib/model";

export function Footer() {
  const t = useText();
  const { books, running, notices, start, stop } = useModel();
  if (running) {
    // the books left out of the round do not count
    const round = books.filter((b) => b.status.kind !== "exists");
    const at = round.findIndex((b) => isWorking(b) || isWaiting(b));
    return (
      <footer className="flex shrink-0 items-center gap-3 border-t bg-card px-4 py-3">
        <p className="text-sm text-muted-foreground tabular-nums">
          {t("footer.book", { i: at < 0 ? round.length : at + 1, total: round.length })}
        </p>
        <Button variant="outline" className="ml-auto h-9 px-4" onClick={stop}>
          <Square />
          {t("actions.stop")}
        </Button>
      </footer>
    );
  }
  const waiting = books.filter(isWaiting).length;
  const refused = notices.some((n) => n.kind === "folder_refused");
  return (
    <footer className="flex shrink-0 items-center gap-3 border-t bg-card px-4 py-3">
      <label htmlFor="folder" className="shrink-0 text-sm text-muted-foreground">
        {t("footer.to")}
      </label>
      <FolderSelect id="folder" />
      <Button className="ml-auto h-9 px-4" disabled={waiting === 0 || refused} onClick={start}>
        <Play />
        {waiting > 0 ? t("actions.convert", { n: waiting }) : t("actions.nothing")}
      </Button>
    </footer>
  );
}
