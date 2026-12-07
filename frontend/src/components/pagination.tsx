import { messages } from "@/constants/messages";
import { Button } from "./button";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav className="mt-3 flex items-center justify-between" aria-label={messages.common.pagination}>
      <span className="text-muted-foreground">
        {messages.common.pageOf(page, pages)} · {messages.common.totalItems(total)}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          {messages.common.previous}
        </Button>
        <Button variant="outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          {messages.common.next}
        </Button>
      </div>
    </nav>
  );
}
