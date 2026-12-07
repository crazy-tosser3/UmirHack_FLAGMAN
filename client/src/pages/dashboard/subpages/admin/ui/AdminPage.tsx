import api from "@lib/api";
import { ico } from "@lib/icon";
import type { UserRole, UserStatus } from "@lib/types";
import { roleLabels, statusLabels, typedEntries } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { useDebounce } from "@shared/hooks/use-debounce";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Pager } from "@shared/pager";
import { SearchInput } from "@shared/search-input";
import { Spinner } from "@shared/spinner";
import { Table } from "@shared/table";
import type { Cell, CellStatus, ColumnConfig } from "@shared/table/model/types";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LuSend } from "react-icons/lu";
import type { AdminUser, AdminUsersPage } from "../model/types";
import { InviteDialog } from "./InviteDialog";
import { DeleteUser, RoleSelect, StatusToggle } from "./UserActions";

const COLUMNS: ColumnConfig[] = [
  { label: "Имя", align: "left" },
  { label: "Почта", align: "left" },
  { label: "Роль", align: "left" },
  { label: "Статус", align: "left" },
  { label: "Telegram", align: "left" },
  { label: "Создан", align: "right" },
  { label: "", align: "center" },
];

const LIMIT_OPTIONS = [20, 50, 100];

const STATUS_CELL: Record<UserStatus, CellStatus> = {
  active: "high",
  pending: "medium",
  blocked: "low",
};

const transformUser = (user: AdminUser, isSelf: boolean): Cell[] => [
  { body: isSelf ? `${user.name} (вы)` : user.name, align: "left" },
  { body: user.email, align: "left" },
  { body: <RoleSelect user={user} disabled={isSelf} />, align: "left" },
  { body: statusLabels[user.status], status: STATUS_CELL[user.status], align: "left" },
  {
    body: user.telegramLinked ? (
      <span className="inline-flex items-center gap-1.5 text-muted">
        <LuSend {...ico} />
        {user.telegramUsername ? `@${user.telegramUsername}` : "привязан"}
      </span>
    ) : (
      "—"
    ),
    align: "left",
  },
  { body: new Date(user.createdAt).toLocaleDateString("ru-RU"), align: "right" },
  {
    body: (
      <div className="flex items-center justify-center gap-1">
        <StatusToggle user={user} disabled={isSelf} />
        <DeleteUser user={user} disabled={isSelf} />
      </div>
    ),
    align: "center",
  },
];

export const AdminPage = () => {
  const { user: me } = useAuth();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchInput, setSearchInput] = useState("");
  const [role, setRole] = useState<UserRole | "">("");
  const [status, setStatus] = useState<UserStatus | "">("");

  const search = useDebounce(searchInput, 300);

  const [prevFilters, setPrevFilters] = useState({ search, limit, role, status });
  if (
    prevFilters.search !== search ||
    prevFilters.limit !== limit ||
    prevFilters.role !== role ||
    prevFilters.status !== status
  ) {
    setPrevFilters({ search, limit, role, status });
    if (page !== 1) setPage(1);
  }

  const { data, isPending, isError, isFetching } = useQuery<AdminUsersPage>({
    queryKey: ["admin-users", page, limit, search, role, status],
    queryFn: async () => {
      const res = await api.get<AdminUsersPage>("/admin/users", {
        params: {
          page,
          limit,
          search: search || undefined,
          role: role || undefined,
          status: status || undefined,
        },
      });
      return res.data;
    },
    placeholderData: (prev) => prev,
  });

  const rows = (data?.items ?? []).map((u) => transformUser(u, u.id === me?.id));

  const totalPages = data ? Math.max(1, Math.ceil(data.total / limit)) : 1;
  const safePage = Math.min(page, totalPages);
  const showLoader = useDelayedValue(isPending && !data, { minDisplay: 300 });
  const showOverlay = isFetching && Boolean(data);

  return (
    <>
      <PageHeader title="Пользователи" meta={data ? data.total : undefined} actions={<InviteDialog />} />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Поиск по имени или почте" />

        <select
          aria-label="Фильтр по роли"
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole | "")}
          className="input w-auto cursor-pointer"
        >
          <option value="">Все роли</option>
          {typedEntries(roleLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <select
          aria-label="Фильтр по статусу"
          value={status}
          onChange={(e) => setStatus(e.target.value as UserStatus | "")}
          className="input w-auto cursor-pointer"
        >
          <option value="">Все статусы</option>
          {typedEntries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <select
          aria-label="Записей на странице"
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="input w-auto cursor-pointer"
        >
          {LIMIT_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n} на странице
            </option>
          ))}
        </select>
      </div>

      <div className="relative">
        {showLoader ? (
          <div className="grid place-items-center p-16">
            <Spinner />
          </div>
        ) : isError ? (
          <div className="p-5">
            <Notice>Не удалось загрузить пользователей</Notice>
          </div>
        ) : (
          <Table columns={COLUMNS} data={rows} />
        )}

        {showOverlay && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-surface/60">
            <Spinner />
          </div>
        )}
      </div>

      <Pager
        summary={data && data.total > 0 ? `Показано ${rows.length} из ${data.total}` : "Нет данных"}
        page={safePage}
        totalPages={totalPages}
        busy={!data}
        onChange={setPage}
      />
    </>
  );
};
