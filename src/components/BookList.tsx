import { useEffect, useRef, useState } from "react";
import { BookRow } from "@/components/BookRow";
import { EditDialog } from "@/components/EditDialog";
import { ReviewDialog } from "@/components/ReviewDialog";
import { useText } from "@/i18n";
import { type Book, fileName, isWorking } from "@/lib/books";
import { useModel } from "@/lib/model";

export function BookList() {
  const t = useText();
  const model = useModel();
  const { books } = model;
  const [editing, setEditing] = useState<number | null>(null);
  const [reviewing, setReviewing] = useState<number | null>(null);
  const twins = findTwins(books);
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
          <BookRow
            key={book.id}
            book={book}
            twin={twins.has(nameOf(book))}
            model={model}
            onEdit={setEditing}
            onReview={setReviewing}
          />
        ))}
      </ul>
      <EditDialog book={books.find((b) => b.id === editing)} onClose={() => setEditing(null)} />
      <ReviewDialog book={books.find((b) => b.id === reviewing)} onClose={() => setReviewing(null)} />
    </main>
  );
}

const nameOf = (book: Book) => fileName(book.path).toLowerCase();

/** The file names that are in the list more than once. */
function findTwins(books: Book[]): Set<string> {
  const seen = new Set<string>();
  return new Set(books.map(nameOf).filter((name) => seen.has(name) || !seen.add(name)));
}
