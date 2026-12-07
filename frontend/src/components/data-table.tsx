import { messages } from "@/constants/messages";
import { Skeleton, EmptyState, ErrorState } from "./states";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[] | null;
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  emptyText: string;
  onRetry?: () => void;
  caption: string;
}

const SKELETON_ROWS = 5;

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  error,
  emptyText,
  onRetry,
  caption,
}: DataTableProps<T>) {
  if (error) return <ErrorState text={error} onRetry={onRetry} />;
  if (!loading && rows && rows.length === 0) return <EmptyState text={emptyText} />;
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className="px-3 py-2 font-semibold">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody aria-busy={loading || undefined}>
          {loading || !rows
            ? Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <tr key={i} aria-label={messages.common.loading}>
                  <td colSpan={columns.length} className="px-3 py-2">
                    <Skeleton />
                  </td>
                </tr>
              ))
            : rows.map((row) => (
                <tr key={rowKey(row)} className="border-t border-border">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-2 align-middle">
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
