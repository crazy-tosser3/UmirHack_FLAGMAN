import { ico } from "@lib/icon";
import { copyText, roleLabels } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { PageTitle } from "@shared/page-title";
import { LuCopy, LuLogOut } from "react-icons/lu";
import { TelegramLink } from "./TelegramLink";

const CopyRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center gap-3 px-6 py-3 text-sm">
    <dt className="w-16 shrink-0 text-muted">{label}</dt>
    <dd className="min-w-0 flex-1 truncate tabular-nums">{value}</dd>
    <button
      type="button"
      aria-label={`Скопировать: ${label}`}
      className="btn btn-ghost btn-icon btn-sm"
      onClick={() => copyText(value)}
    >
      <LuCopy {...ico} />
    </button>
  </div>
);

export const ProfilePage = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageTitle title="Профиль" />

      <section className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface p-6">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-lav-soft font-display text-xl font-medium text-lav-ink">
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-medium">{user.name}</h1>
          <p className="text-sm text-muted">{roleLabels[user.role]}</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => logout()}>
          <LuLogOut {...ico} />
          Выйти
        </button>
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <h2 className="border-b border-line px-6 py-4 font-display text-base font-medium">Личная информация</h2>
        <dl className="flex flex-col divide-y divide-line">
          <CopyRow label="Почта" value={user.email} />
          <CopyRow label="ID" value={user.id} />
        </dl>
      </section>

      <TelegramLink user={user} />
    </div>
  );
};
