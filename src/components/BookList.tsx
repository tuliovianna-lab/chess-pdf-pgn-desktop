import { useEffect, useRef, useState } from "react";
import { BookRow } from "@/components/BookRow";
import { EditDialog } from "@/components/EditDialog";
import { ReviewDialog } from "@/components/ReviewDialog";
import { useText } from "@/i18n";
import { isWorking } from "@/lib/books";
import { useModel } from "@/lib/model";

export function BookList() {
  const t = useText();
  const { books } = useModel();
  const [editing, setEditing] = useState<number | null>(null);
  const [reviewing, setReviewing] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const working = books.find(isWorking)?.id;

  // in a long list, follow the book that is being converted
  useEffect(() => {
    if (working !== undefined) list.current?.querySelector(`[data-book="${working}"]`)?.scrollIntoView({ block: "nearest" });
  }, [working]);

  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
      <ul ref={list} aria-label={t("list.label")} className="divide-y overflow-hidden rounded-xl border bg-card">
        {books.map((book) => (
          <BookRow key={book.id} book={book} onEdit={() => setEditing(book.id)} onReview={() => setReviewing(book.id)} />
        ))}
      </ul>
      <EditDialog book={books.find((b) => b.id === editing)} onClose={() => setEditing(null)} />
      <ReviewDialog book={books.find((b) => b.id === reviewing)} onClose={() => setReviewing(null)} />
    </main>
  );
}
