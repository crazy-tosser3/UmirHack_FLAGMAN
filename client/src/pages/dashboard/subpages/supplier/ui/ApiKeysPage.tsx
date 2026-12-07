import api from "@lib/api";
import { ico } from "@lib/icon";
import { apiErrorMessage, copyText, formatDateTime } from "@lib/utils";
import { Field } from "@shared/field";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Spinner } from "@shared/spinner";
import { Table } from "@shared/table";
import type { Cell, ColumnConfig } from "@shared/table/model/types";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuCopy, LuPlus, LuTrash2 } from "react-icons/lu";
import { NavLink } from "react-router-dom";
import type { SupplierApiKey, SupplierApiKeyCreated } from "../model/types";

const COLUMNS: ColumnConfig[] = [
  { label: "Название", align: "left" },
  { label: "Создан", align: "left" },
  { label: "Использован", align: "left" },
  { label: "", align: "center" },
];

export const ApiKeysPage = () => {
  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [created, setCreated] = useState<SupplierApiKeyCreated | null>(null);
  const [revoking, setRevoking] = useState<SupplierApiKey | null>(null);

  const { data, isPending, isError } = useQuery<SupplierApiKey[]>({
    queryKey: ["supplier-api-keys"],
    queryFn: async () => (await api.get<SupplierApiKey[]>("/supplier/api-keys")).data,
  });

  const createMutation = useMutation({
    mutationFn: async (keyName: string) =>
      (await api.post<SupplierApiKeyCreated>("/supplier/api-keys", { name: keyName.trim() || undefined })).data,
    onSuccess: (key) => {
      queryClient.invalidateQueries({ queryKey: ["supplier-api-keys"] });
      setCreated(key);
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось создать ключ"), "error"),
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/supplier/api-keys/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supplier-api-keys"] });
      newToast("Ключ отозван", "success");
      setRevoking(null);
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось отозвать ключ"), "error"),
  });

  const openCreate = () => {
    setName("");
    setCreated(null);
    setCreateOpen(true);
  };

  const closeCreate = (open: boolean) => {
    setCreateOpen(open);
    if (!open) {
      setName("");
      setCreated(null);
    }
  };

  const rows: Cell[][] = (data ?? []).map((key) => [
    { body: key.name || "Без названия", align: "left" },
    { body: formatDateTime(key.createdAt), align: "left" },
    { body: key.lastUsedAt ? formatDateTime(key.lastUsedAt) : "—", align: "left" },
    {
      body: (
        <button
          type="button"
          title="Отозвать ключ"
          aria-label="Отозвать ключ"
          onClick={() => setRevoking(key)}
          className="btn btn-danger btn-icon btn-sm"
        >
          <LuTrash2 {...ico} />
        </button>
      ),
      align: "center",
    },
  ]);

  return (
    <>
      <PageHeader
        title="API-ключи"
        meta={data ? data.length : undefined}
        actions={
          <button type="button" onClick={openCreate} className="btn btn-primary btn-sm">
            <LuPlus {...ico} />
            Новый ключ
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3 text-sm text-muted">
        <p className="max-w-xl">
          Ключ открывает доступ к API поставщика без пароля. Храните его в надёжном месте — после закрытия окна
          значение больше не покажется.
        </p>
        <NavLink
          to="/dashboard/supplier/docs"
          className="underline underline-offset-4 transition-colors hover:text-fg"
        >
          Как пользоваться ключом
        </NavLink>
      </div>

      {isPending ? (
        <div className="grid place-items-center p-16">
          <Spinner />
        </div>
      ) : isError ? (
        <div className="p-5">
          <Notice>Не удалось загрузить ключи</Notice>
        </div>
      ) : rows.length === 0 ? (
        <div className="p-5">
          <Notice>Ключей пока нет. Создайте первый, чтобы подключить свою систему к Pantry.</Notice>
        </div>
      ) : (
        <Table columns={COLUMNS} data={rows} />
      )}

      <Modal
        open={createOpen}
        onOpenChange={closeCreate}
        size="sm"
        title={created ? "Ключ создан" : "Новый API-ключ"}
        description={created ? "Сохраните ключ — он показывается только один раз" : "Название нужно только для удобства"}
      >
        {created ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2 rounded-lg border border-line bg-sunken py-1.5 pl-3 pr-1.5">
              <span className="flex-1 truncate text-sm tabular-nums">{created.apiKey}</span>
              <button
                type="button"
                aria-label="Скопировать ключ"
                onClick={() => copyText(created.apiKey)}
                className="btn btn-ghost btn-icon btn-sm"
              >
                <LuCopy {...ico} />
              </button>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => closeCreate(false)} className="btn btn-primary">
                Готово
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate(name);
            }}
            className="flex flex-col gap-5"
          >
            <Field label="Название" hint="Необязательно. Например, «Склад» или «1С»">
              <input
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Основной ключ"
                className="input"
              />
            </Field>

            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => closeCreate(false)}>
                Отмена
              </button>
              <button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
                {createMutation.isPending ? "Создание" : "Создать ключ"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(revoking)}
        onOpenChange={(open) => {
          if (!open) setRevoking(null);
        }}
        size="sm"
        title="Отозвать ключ"
        description={revoking?.name || "Без названия"}
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm text-muted">
            Интеграции с этим ключом перестанут работать сразу. Вернуть ключ нельзя, можно создать новый.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setRevoking(null)}>
              Отмена
            </button>
            <button
              type="button"
              disabled={revokeMutation.isPending}
              onClick={() => revoking && revokeMutation.mutate(revoking.id)}
              className="btn bg-danger text-on-accent hover:opacity-90"
            >
              {revokeMutation.isPending ? "Отзыв" : "Отозвать"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
