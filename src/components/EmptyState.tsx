import { ArrowRight, FilePlus2, FolderPlus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n";
import { useModel } from "@/lib/model";

export function EmptyState() {
  const t = useText();
  const { addFiles, addFolder } = useModel();
  return (
    <main className="flex min-h-0 flex-1 flex-col px-4 pb-4">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center-safe gap-7 overflow-y-auto rounded-xl border-2 border-dashed border-input bg-card px-6 py-6">
        <Example />
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">{t("empty.title")}</h1>
          <p className="mt-2 text-pretty text-muted-foreground">{t("empty.body")}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button className="h-10 px-4" onClick={addFiles}>
            <FilePlus2 />
            {t("empty.files")}
          </Button>
          <Button variant="outline" className="h-10 px-4" onClick={addFolder}>
            <FolderPlus />
            {t("empty.folder")}
          </Button>
        </div>
      </div>
      <p className="flex items-center justify-center gap-1.5 pt-3 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0" aria-hidden />
        {t("empty.privacy")}
      </p>
    </main>
  );
}

/** What the app does, in one line of an invented book: print on the left, file on the right. */
function Example() {
  const t = useText();
  return (
    <div className="hidden items-center justify-center gap-5 [@media(min-height:600px)]:flex">
      <figure>
        <figcaption className="mb-1.5 text-xs text-muted-foreground">{t("empty.book")}</figcaption>
        <p className="flex h-24 w-64 items-center rounded-[3px] border bg-[var(--paper)] px-5 font-print text-[17px] leading-snug shadow-sm">
          <span>
            <b>14.♘f3 ♗g4 15.h3!?</b> keeps a small edge, as 15...♗h5 loses time.
          </span>
        </p>
      </figure>
      <ArrowRight className="mt-5 size-5 shrink-0 text-primary" aria-hidden />
      <figure>
        <figcaption className="mb-1.5 text-xs text-muted-foreground">{t("empty.file")}</figcaption>
        <p className="flex h-24 w-64 items-center rounded-lg bg-muted px-5 font-file text-[13px] leading-relaxed">
          <span>
            14. Nf3 Bg4 15. h3 $5 <span className="text-primary">{"{ keeps a small edge, as 15...Bh5 loses time. }"}</span>
          </span>
        </p>
      </figure>
    </div>
  );
}
