import { ico } from "@lib/icon";
import type { ReactNode } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";

interface PagerProps {
  summary: ReactNode;
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  busy?: boolean;
  children?: ReactNode;
}

export const Pager = ({ summary, page, totalPages, onChange, busy, children }: PagerProps) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm">
    <span className="tabular-nums text-muted">{summary}</span>

    <div className="flex items-center gap-2">
      {totalPages > 1 && (
        <>
          <span className="px-1 tabular-nums text-muted">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            aria-label="Предыдущая страница"
            disabled={busy || page <= 1}
            onClick={() => onChange(page - 1)}
            className="btn btn-secondary btn-icon btn-sm"
          >
            <LuChevronLeft {...ico} />
          </button>
          <button
            type="button"
            aria-label="Следующая страница"
            disabled={busy || page >= totalPages}
            onClick={() => onChange(page + 1)}
            className="btn btn-secondary btn-icon btn-sm"
          >
            <LuChevronRight {...ico} />
          </button>
        </>
      )}
      {children}
    </div>
  </div>
);
