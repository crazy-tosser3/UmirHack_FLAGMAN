import type { Unit } from "@lib/types";
import { units } from "@lib/utils";

interface TooltipEntry {
  name?: string | number;
  value?: number | string | readonly (number | string)[];
  color?: string;
  payload?: { unit?: Unit };
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: readonly TooltipEntry[];
  label?: string | number;
}

export const ChartTooltip = ({ active, payload, label }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm shadow-lg">
      <p className="mb-1.5">{label}</p>
      <ul className="flex flex-col gap-1">
        {payload.map((entry) => {
          const unit = entry.payload?.unit;
          return (
            <li key={String(entry.name)} className="flex items-center gap-2 text-muted">
              <i className="size-2 shrink-0 rounded-sm" style={{ background: entry.color }} />
              <span>{entry.name}</span>
              <b className="ml-auto pl-4 font-medium tabular-nums text-fg">
                {String(entry.value)} {unit ? units[unit] : ""}
              </b>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
