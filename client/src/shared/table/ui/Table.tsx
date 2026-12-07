import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import { StatusTag, type StatusTone } from "@shared/status-tag";
import { LuArrowDown, LuArrowUp, LuChevronsUpDown } from "react-icons/lu";
import type { Cell, CellStatus, ColumnConfig, TableProps } from "../model/types";

type Align = NonNullable<ColumnConfig["align"]>;

const ALIGN: Record<Align, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const TONE: Record<CellStatus, StatusTone> = {
  high: "ok",
  medium: "warn",
  low: "danger",
};

const HEAD = "h-10 whitespace-nowrap border-b border-line px-4 text-xs font-normal text-muted";

const SortIcon = ({ active, direction }: { active: boolean; direction?: "asc" | "desc" }) => {
  if (!active) return <LuChevronsUpDown {...ico} size={12} className="text-faint" />;
  return direction === "asc" ? <LuArrowUp {...ico} size={12} /> : <LuArrowDown {...ico} size={12} />;
};

const BodyCell = ({ data }: { data: Cell }) => {
  const align = data.align ?? "left";

  return (
    <td className={cn("h-12 border-b border-line px-4", ALIGN[align])}>
      {data.status !== undefined ? (
        <StatusTag tone={TONE[data.status]}>{data.body}</StatusTag>
      ) : (
        <span
          className={cn(
            "block",
            align === "left" && "max-w-72 truncate",
            typeof data.body === "number" && "tabular-nums",
          )}
        >
          {data.body}
        </span>
      )}
    </td>
  );
};

export const Table = ({ columns, data, sort, onSort }: TableProps) => (
  <div className="max-h-[min(70dvh,44rem)] overflow-auto">
    <table className="w-full border-separate border-spacing-0 text-sm">
      <thead className="sticky top-0 z-10 bg-surface">
        <tr>
          <th className={cn(HEAD, "w-14 text-center")}>#</th>
          {columns.map((col, index) => {
            const isActive = sort?.key === col.sortKey;
            const canSort = Boolean(col.sortable && col.sortKey && onSort);

            return (
              <th
                key={index}
                scope="col"
                aria-sort={isActive ? (sort?.direction === "asc" ? "ascending" : "descending") : undefined}
                className={cn(HEAD, ALIGN[col.align ?? "left"])}
              >
                {canSort ? (
                  <button
                    type="button"
                    onClick={() => col.sortKey && onSort?.(col.sortKey)}
                    className="inline-flex items-center gap-1.5 rounded transition-colors hover:text-fg"
                  >
                    {col.label}
                    <SortIcon active={isActive} direction={sort?.direction} />
                  </button>
                ) : (
                  col.label
                )}
              </th>
            );
          })}
        </tr>
      </thead>

      <tbody className="[&>tr:last-child>td]:border-b-0">
        {data.length === 0 ? (
          <tr>
            <td colSpan={columns.length + 1} className="p-10 text-center text-muted">
              Ничего не найдено
            </td>
          </tr>
        ) : (
          data.map((row, index) => (
            <tr key={index} className="transition-colors hover:bg-sunken">
              <td className="h-12 border-b border-line px-4 text-center tabular-nums text-faint">{index + 1}</td>
              {row.map((cell, i) => (
                <BodyCell data={cell} key={i} />
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);
