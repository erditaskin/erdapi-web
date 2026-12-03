import { useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState, type FormEvent } from "react";
import {
  admin,
  resources,
  type HubApp,
  type Resource,
} from "../../lib/data/admin";
import { copy } from "../../lib/i18n/admin";
import { AppButton } from "../../lib/ui/components/AppButton/AppButton";
import { AppCheckbox } from "../../lib/ui/components/AppCheckbox/AppCheckbox";
import { AppInput } from "../../lib/ui/components/AppInput/AppInput";
import { AppTable } from "../../lib/ui/components/AppTable/AppTable";
import { AppText } from "../../lib/ui/components/AppText/AppText";

const AppForm = ({
  app,
  onCancel,
  onSaved,
}: {
  app?: HubApp;
  onCancel: () => void;
  onSaved: (settings: Pick<HubApp, "id" | "resources">) => void;
}) => {
  const client = useQueryClient();
  const [id, setId] = useState(app?.id ?? "");
  const [label, setLabel] = useState(app?.label ?? "");
  const [enabled, setEnabled] = useState<Resource[]>(app?.resources ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const settings = {
      id,
      label: label.trim(),
      resources: resources.filter((item) => enabled.includes(item)),
    };
    try {
      await admin.saveApp(settings, !app);
      client.setQueryData<HubApp[]>(["apps"], (current = []) =>
        [
          ...current.filter((item) => item.id !== id),
          { ...settings, connected: app?.connected ?? false },
        ].sort((a, b) => a.label.localeCompare(b.label, "tr")),
      );
      void client.invalidateQueries({ queryKey: ["apps"] });
      onSaved(settings);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Uygulama kaydedilemedi.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="okr-form-stack evopanel-password-form"
      onSubmit={(event) => void submit(event)}
    >
      <AppInput
        label="Uygulama kimliği"
        required
        pattern="[a-z0-9][a-z0-9\-]*"
        maxLength={63}
        readOnly={Boolean(app)}
        value={id}
        onChange={(event) => setId(event.target.value)}
        hint={app ? undefined : "Küçük harf, rakam ve tire kullan."}
      />
      <AppInput
        label="Uygulama adı"
        required
        maxLength={100}
        value={label}
        onChange={(event) => setLabel(event.target.value)}
      />
      <fieldset>
        <legend>Sol menü ekranları</legend>
        {resources.map((item) => (
          <AppCheckbox
            key={item}
            label={copy[item]}
            checked={enabled.includes(item)}
            onCheckedChange={(checked) =>
              setEnabled((previous) =>
                checked === true
                  ? [...previous, item]
                  : previous.filter((value) => value !== item),
              )
            }
          />
        ))}
      </fieldset>
      {error && <AppText role="alert">{error}</AppText>}
      <div>
        <AppButton type="submit" disabled={busy || !label.trim()}>
          Kaydet
        </AppButton>{" "}
        <AppButton
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={onCancel}
        >
          Vazgeç
        </AppButton>
      </div>
    </form>
  );
};

export const AppsPanel = ({
  apps,
  onSaved,
}: {
  apps: HubApp[];
  onSaved: (settings: Pick<HubApp, "id" | "resources">) => void;
}) => {
  const [editing, setEditing] = useState<HubApp | "new" | null>(null);
  const [saved, setSaved] = useState(false);
  const columns: ColumnDef<HubApp>[] = [
    { accessorKey: "label", header: "Uygulama adı", enableSorting: false },
    { accessorKey: "id", header: "Kimlik", enableSorting: false },
    {
      id: "resources",
      header: "Sol menü ekranları",
      cell: ({ row }) =>
        row.original.resources.map((item) => copy[item]).join(", ") || "—",
    },
    {
      id: "source",
      header: "Veri kaynağı",
      cell: ({ row }) =>
        row.original.connected ? "Bağlı" : "Bağlantı bekliyor",
    },
    {
      id: "edit",
      header: "İşlem",
      cell: ({ row }) => (
        <AppButton
          variant="ghost"
          aria-label={`${row.original.label} uygulamasını düzenle`}
          onClick={() => {
            setSaved(false);
            setEditing(row.original);
          }}
        >
          Düzenle
        </AppButton>
      ),
    },
  ];
  return (
    <div className="okr-form-stack">
      <div>
        <AppButton
          onClick={() => {
            setSaved(false);
            setEditing("new");
          }}
        >
          Yeni uygulama
        </AppButton>
      </div>
      {saved && <AppText role="status">Uygulama kaydedildi.</AppText>}
      {editing && (
        <AppForm
          key={editing === "new" ? "new-app" : `edit-${editing.id}`}
          app={editing === "new" ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSaved={(settings) => {
            onSaved(settings);
            setEditing(null);
            setSaved(true);
          }}
        />
      )}
      <AppTable
        caption={copy.apps}
        items={apps}
        columns={columns}
        getRowId={(app) => app.id}
        sorting={[]}
        onSortingChange={() => {}}
        showReadyStatus={false}
      />
    </div>
  );
};
