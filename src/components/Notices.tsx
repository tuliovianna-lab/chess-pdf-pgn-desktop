import { cn } from "cn";
import { CircleAlert, Info, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n";
import { isWaiting } from "@/lib/books";
import { type Notice, useModel } from "@/lib/model";

export function Notices() {
  const { notices } = useModel();
  return (
    <div role="status" className="shrink-0 space-y-2 px-4 not-empty:pb-3">
      <Summary />
      {notices.map((notice) => (
        <NoticeBar key={notice.kind} notice={notice} />
      ))}
    </div>
  );
}

function NoticeBar({ notice }: { notice: Notice }) {
  const t = useText();
  const { dismiss, includeSubfolders } = useModel();
  const close = (
    <Button variant="ghost" size="icon-xs" aria-label={t("actions.dismiss")} onClick={() => dismiss(notice)}>
      <X />
    </Button>
  );
  switch (notice.kind) {
    case "no_pdf":
      return <Bar action={close}>{t("notice.noPdf")}</Bar>;
    case "file_gone":
      return <Bar action={close}>{t("notice.fileGone")}</Bar>;
    case "no_graphics":
      return <Bar action={close}>{t("notice.noGraphics")}</Bar>;
    case "folder_refused":
      return <Bar problem>{t("notice.refused", { folder: notice.folder })}</Bar>;
    case "subfolders": {
      const include = (
        <Button variant="outline" size="sm" onClick={includeSubfolders}>
          {t("notice.include")}
        </Button>
      );
      return (
        <Bar action={<>{include}{close}</>}>{t("notice.subfolders", { n: notice.count })}</Bar>
      );
    }
  }
}

/** After a round, what came out of it. */
function Summary() {
  const t = useText();
  const { books, running, clear } = useModel();
  const done = books.flatMap((b) => (b.status.kind === "done" ? [b.status] : []));
  if (running || done.length === 0 || books.some(isWaiting)) return null;
  const failed = books.filter((b) => b.status.kind === "failed" || b.status.kind === "empty").length;
  const check = done.reduce((sum, status) => sum + status.notes.length, 0);
  return (
    <div className="flex min-h-9 items-center gap-3 px-1">
      <p className="text-lg font-semibold tracking-tight">{t("summary.done", { n: done.length })}</p>
      <p className="text-sm text-muted-foreground tabular-nums">
        {check > 0 && <span className="text-attention">{t("summary.check", { n: check })}</span>}
        {check > 0 && failed > 0 && " · "}
        {failed > 0 && <span className="text-destructive">{t("summary.failed", { n: failed })}</span>}
      </p>
      <Button variant="ghost" size="sm" className="ml-auto" onClick={clear}>
        {t("list.clear")}
      </Button>
    </div>
  );
}

function Bar({ children, action, problem }: { children: ReactNode; action?: ReactNode; problem?: boolean }) {
  const Icon = problem ? CircleAlert : Info;
  return (
    <div className={cn("flex items-center gap-2.5 rounded-lg border bg-card py-2 pr-2 pl-3 text-sm", problem && "border-destructive/50")}>
      <Icon className={cn("size-4 shrink-0", problem ? "text-destructive" : "text-muted-foreground")} aria-hidden />
      <p className="min-w-0 flex-1 text-pretty">{children}</p>
      {action}
    </div>
  );
}
