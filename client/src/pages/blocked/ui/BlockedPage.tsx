import { ico } from "@lib/icon";
import type { AccessBlock } from "@lib/types";
import { copyText, formatDateTime } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { PageTitle } from "@shared/page-title";
import { LuCopy, LuLockKeyhole } from "react-icons/lu";
import { useNavigate } from "react-router-dom";

const REASON_LABELS: Record<string, string> = {
  terms: "Нарушение условий использования",
  payment: "Вопросы по оплате",
  security: "Требуется проверка безопасности",
  owner_request: "Решение владельца организации",
  abuse: "Подозрительная активность",
  local_admin: "Решение администратора ресторана",
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start gap-4 py-3 text-sm">
    <dt className="w-28 shrink-0 text-muted">{label}</dt>
    <dd className="min-w-0 flex-1 text-fg">{value}</dd>
  </div>
);

const IdRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-start gap-4 py-3 text-sm">
    <dt className="w-28 shrink-0 text-muted">{label}</dt>
    <dd className="min-w-0 flex-1 break-all font-mono text-[12px] leading-5 text-fg">{value}</dd>
    <button
      type="button"
      aria-label={`Скопировать ${label}`}
      className="btn btn-ghost btn-icon btn-sm -my-1"
      onClick={() => copyText(value)}
    >
      <LuCopy {...ico} />
    </button>
  </div>
);

export function BlockedPage({ block }: { block: AccessBlock }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const isOrg = block.code === "ORG_DISABLED";

  const handleSwitch = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-page px-6 py-12">
      <PageTitle title="ID Аккаунта отключен" />
      <section
        className="w-full max-w-[430px]"
        aria-live="polite"
        data-status-version={block.statusVersion}
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
          Система аккаунтов
        </p>

        <div className="mt-7 grid size-11 place-items-center rounded-xl border border-line bg-surface text-muted">
          <LuLockKeyhole className="size-5" strokeWidth={1.5} />
        </div>

        <h1 className="mt-6 font-display text-[26px] font-medium leading-[1.2] tracking-[-0.01em]">
          ID Аккаунта отключен
        </h1>

        <p className="mt-3 max-w-[40ch] text-sm leading-6 text-muted">
          {isOrg
            ? "Доступ ограничен для организации, к которой привязан ваш аккаунт."
            : "Доступ к рабочему пространству приостановлен. Войдите под другим аккаунтом или обратитесь в поддержку."}
        </p>

        <dl className="mt-8 divide-y divide-line border-y border-line">
          <IdRow label="Account ID" value={block.accountId} />
          {block.orgId && <IdRow label="Org ID" value={block.orgId} />}
          <Row label="Статус" value="Отключен" />
          <Row
            label="Причина"
            value={block.reasonCode
              ? REASON_LABELS[block.reasonCode] ?? "Решение системы аккаунтов"
              : "Решение системы аккаунтов"}
          />
        </dl>

        <button
          type="button"
          className="btn mt-6 w-full bg-fg text-page hover:opacity-90"
          onClick={handleSwitch}
        >
          Выйти и сменить аккаунт
        </button>

        {block.supportUrl && (
          <a
            href={block.supportUrl}
            className="mt-4 inline-flex rounded text-sm text-muted underline underline-offset-4 transition-colors hover:text-fg"
          >
            Написать в поддержку
          </a>
        )}

        <p className="mt-8 text-xs leading-5 text-faint">
          Если вы считаете, что это ошибка, укажите Account ID в обращении —
          технические детали блокировки доступны поддержке.
        </p>

        <p className="mt-6 text-[11px] text-faint">
          Pantry · {block.deploymentMode === "cloud" ? "cloud" : "self-hosted"} · проверено{" "}
          {formatDateTime(block.checkedAt ?? new Date().toISOString())}
        </p>
      </section>
    </main>
  );
}
