import type { StatusTone } from "@shared/status-tag";

export const planStatuses: Record<string, { label: string; tone: StatusTone }> = {
  planned: { label: "Запланирована", tone: "warn" },
  fulfilled: { label: "Выполнена", tone: "ok" },
  rejected: { label: "Отклонена", tone: "danger" },
  cancelled: { label: "Отменена", tone: "neutral" },
};

export const planStatus = (status: string) => planStatuses[status] ?? { label: status, tone: "neutral" as StatusTone };
