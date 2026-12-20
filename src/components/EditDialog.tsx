import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useText } from "@/i18n";
import type { Book } from "@/lib/books";
import { useModel } from "@/lib/model";

const field =
  "mt-1 h-9 w-full rounded-lg border border-input bg-card px-2.5 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function EditDialog({ book, onClose }: { book: Book | undefined; onClose: () => void }) {
  const t = useText();
  const { rename } = useModel();
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (book) rename(book.id, String(form.get("title")).trim() || book.title, String(form.get("author")).trim());
    onClose();
  };
  return (
    <Dialog open={book !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={save} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{t("edit.title")}</DialogTitle>
            <DialogDescription>{t("edit.body")}</DialogDescription>
          </DialogHeader>
          <label>
            {t("edit.bookTitle")}
            <input name="title" defaultValue={book?.title} className={field} />
          </label>
          <label>
            {t("edit.author")} <span className="text-muted-foreground">({t("edit.optional")})</span>
            <input name="author" defaultValue={book?.author} className={field} />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t("actions.cancel")}
            </Button>
            <Button type="submit">{t("actions.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
