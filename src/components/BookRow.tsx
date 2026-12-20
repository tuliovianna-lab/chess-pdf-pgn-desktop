import { cn } from "cn";
import {
  CircleCheck,
  CircleSlash,
  CircleX,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  FolderOpen,
  LoaderCircle,
  Pencil,
  SkipForward,
  X,
} from "lucide-react";
import { type ComponentType, memo, type ReactNode } from "react";
import { Rank } from "@/components/Rank";
import { Tip } from "@/components/Tip";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n";
import { type Book, fileName, isWorking, type Status } from "@/lib/books";
import { timeLeft } from "@/lib/format";
import type { AppModel } from "@/lib/model";

const icons: Record<Status["kind"], [ComponentType<{ className?: string }>, string]> = {
  waiting: [Clock3, "text-muted-foreground"],
  exists: [FileCheck2, "text-muted-foreground"],
  opening: [LoaderCircle, "text-primary motion-safe:animate-spin"],
  reading: [LoaderCircle, "text-primary motion-safe:animate-spin"],
  done: [CircleCheck, "text-primary"],
  empty: [CircleSlash, "text-attention"],
  stopped: [CircleSlash, "text-muted-foreground"],
  failed: [CircleX, "text-destructive"],
};

/** `twin`: there is another book with the same file name, so this one is told apart by its folder. */
type Props = {
  book: Book;
  twin: boolean;
  model: AppModel;
  onEdit: (id: number) => void;
  onReview: (id: number) => void;
};

/**
 * Drawn again only when its own book changes: while one book is read, a list of hundreds stands still. What the buttons
 * do never changes, so an older `model` is as good as the new one.
 */
export const BookRow = memo(Row, (old, now) => old.book === now.book && old.twin === now.twin && old.model.running === now.model.running);

function Row({ book, twin, model, onEdit, onReview }: Props) {
  const t = useText();
  const { skip, remove } = model;
  const [Icon, tone] = icons[book.status.kind];
  const working = isWorking(book);
  return (
    <li data-book={book.id} className={cn("px-4 py-3", working && "bg-accent/60")}>
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", tone)} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium" title={`${book.title}\n${book.path}`}>
            {book.title}
            {book.author && <span className="font-normal text-muted-foreground"> {t("list.by", { author: book.author })}</span>}
          </p>
          <Details book={book} twin={twin} model={model} />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Actions book={book} model={model} onEdit={onEdit} onReview={onReview} />
          {working ? (
            <IconAction text={t("actions.skip")} icon={<SkipForward />} onClick={skip} />
          ) : (
            <IconAction text={t("list.remove")} icon={<X />} onClick={() => leaveRow(book.id, remove)} />
          )}
        </div>
      </div>
      {working && <Progress status={book.status} />}
    </li>
  );
}

/** Keeps the keyboard in the list: without this, the focus would be lost with the row. */
function leaveRow(id: number, remove: (id: number) => void) {
  const row = document.querySelector(`[data-book="${id}"]`);
  const next = row?.nextElementSibling ?? row?.previousElementSibling;
  if (row?.contains(document.activeElement)) next?.querySelector<HTMLElement>("button:last-of-type")?.focus();
  remove(id);
}

/** The line under the title: what happened, or the file when nothing did. */
function Details({ book: { status, path }, twin, model }: Pick<Props, "book" | "twin" | "model">) {
  const t = useText();
  const line = (what: string, more: string, tone = "text-foreground") => (
    <p className="mt-0.5 text-sm text-pretty text-muted-foreground">
      <span className={tone}>{what}.</span> {more}
    </p>
  );
  switch (status.kind) {
    case "waiting":
      return (
        <p className="mt-0.5 truncate text-sm text-muted-foreground" title={path}>
          {model.running ? t("status.queued") : twin ? path : fileName(path)}
        </p>
      );
    case "exists":
      return line(t("status.exists"), t("status.existsHint"));
    case "empty":
      return line(t("status.empty"), t("status.emptyHint"), "text-attention");
    case "stopped":
      return line(t("status.stopped"), t("status.stoppedHint"));
    case "failed":
      return line(t(`problem.${status.problem}`), [t(`problem.${status.problem}Hint`), status.detail && `(${status.detail})`].filter(Boolean).join(" "), "text-destructive");
    case "done":
      return (
        <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
          {t("status.games", { n: status.games })} · {t("status.moves", { n: status.moves })}
        </p>
      );
    default:
      return null;
  }
}

function Progress({ status }: { status: Status }) {
  const t = useText();
  const reading = status.kind === "reading" ? status : null;
  const text = reading ? t("status.reading", { done: reading.done, total: reading.total }) : t("status.opening");
  const left = reading?.secondsLeft ?? null;
  return (
    <div className="pl-8">
      <p className="mb-2 flex justify-between gap-4 text-sm text-muted-foreground tabular-nums">
        <span>{text}</span>
        {left !== null && <span>{timeLeft(t, left)}</span>}
      </p>
      <Rank value={reading ? reading.done / (reading.total || 1) : null} label={text} />
    </div>
  );
}

function Actions({ book: { id, status }, model, onEdit, onReview }: Omit<Props, "twin">) {
  const t = useText();
  const { again, openPgn, openFolder } = model;
  const folder = <IconAction text={t("actions.openFolder")} icon={<FolderOpen />} onClick={() => openFolder(id)} />;
  switch (status.kind) {
    case "waiting":
      return <IconAction text={t("list.edit")} icon={<Pencil />} onClick={() => onEdit(id)} />;
    case "exists":
      return (
        <>
          <Tip text={t("actions.againHint")}>
            <Button variant="outline" size="sm" onClick={() => again(id)}>
              {t("actions.again")}
            </Button>
          </Tip>
          {folder}
        </>
      );
    case "stopped":
    case "failed":
      return (
        <Button variant="outline" size="sm" onClick={() => again(id)}>
          {t("actions.retry")}
        </Button>
      );
    case "done":
      return (
        <>
          {status.notes.length > 0 ? (
            <Button variant="ghost" size="sm" className="text-attention hover:text-attention" onClick={() => onReview(id)}>
              <ClipboardCheck />
              {t("actions.check", { n: status.notes.length })}
            </Button>
          ) : (
            <span className="px-2 text-sm text-muted-foreground">{t("actions.nothingToCheck")}</span>
          )}
          <Button variant="outline" size="sm" onClick={() => openPgn(id)}>
            {t("actions.openPgn")}
          </Button>
          {folder}
        </>
      );
    default:
      return null;
  }
}

function IconAction({ text, icon, onClick }: { text: string; icon: ReactNode; onClick: () => void }) {
  return (
    <Tip text={text}>
      <Button variant="ghost" size="icon-sm" aria-label={text} className="text-muted-foreground" onClick={onClick}>
        {icon}
      </Button>
    </Tip>
  );
}
