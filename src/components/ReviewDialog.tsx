import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useText } from "@/i18n";
import type { Book, Note } from "@/lib/books";
import { useModel } from "@/lib/model";

export function ReviewDialog({ book, onClose }: { book: Book | undefined; onClose: () => void }) {
  const t = useText();
  const { openList, settings } = useModel();
  const notes = book?.status.kind === "done" ? book.status.notes : [];
  return (
    <Dialog open={book !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100vh-3rem)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-xl">
        <DialogHeader className="pr-8">
          <DialogTitle>{t("review.title")}</DialogTitle>
          <DialogDescription>{t("review.body")}</DialogDescription>
        </DialogHeader>
        <div className="-mx-5 overflow-y-auto border-y px-5">
          {byPage(notes).map(([page, group]) => (
            <section key={page} className="grid grid-cols-[8.5rem_1fr] gap-x-4 border-b py-3 last:border-b-0">
              <h3 className="text-muted-foreground tabular-nums">{t("review.page", { n: page })}</h3>
              <ul className="min-w-0 space-y-2">
                {group.map((note) => (
                  <li key={note.topic.en + note.text}>
                    <p>{note.topic[settings.lang]}</p>
                    <p className="font-file text-[13px] break-words text-muted-foreground">{note.text}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <DialogFooter>
          {book?.status.kind === "done" && book.status.list && (
            <Button variant="outline" onClick={() => openList(book.id)}>
              <FileText />
              {t("review.open")}
            </Button>
          )}
          <Button onClick={onClose}>{t("actions.close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function byPage(notes: Note[]): [number, Note[]][] {
  const pages = new Map<number, Note[]>();
  for (const note of notes) pages.set(note.page, [...(pages.get(note.page) ?? []), note]);
  return [...pages].sort(([a], [b]) => a - b);
}
