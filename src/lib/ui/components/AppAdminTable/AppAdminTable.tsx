import { useState } from "react";
import { EllipsisVertical, ListFilter, X } from "lucide-react";
import { AppButton } from "../AppButton/AppButton";
import { AppCheckbox } from "../AppCheckbox/AppCheckbox";
import { AppMenu, type AppMenuItem } from "../AppMenu/AppMenu";
import { AppText } from "../AppText/AppText";
import {
  AppColumnFilterDialog,
  filterDescription,
  filterText,
  type ColumnFilter,
  type ColumnFilterConfig,
} from "../AppTableFilters/AppTableFilters";
import { AppTable, type AppTableProps } from "../AppTable/AppTable";

type Selection = {
  ids: ReadonlySet<string>;
  onChange: (ids: Set<string>) => void;
  allLabel: string;
  rowLabel: (id: string) => string;
};

export const AppRowActions = ({
  label,
  items,
}: {
  label: string;
  items: readonly AppMenuItem[];
}) => (
  <AppMenu
    label={label}
    trigger={
      <AppButton variant="ghost" size="small" aria-label={label}>
        <EllipsisVertical size={16} aria-hidden="true" />
      </AppButton>
    }
    items={items}
  />
);

export const AppAdminTable = <T,>({
  selection,
  filters,
  bulkActions,
  ...table
}: AppTableProps<T> & {
  selection?: Selection;
  bulkActions?: readonly {
    label: string;
    disabled?: boolean;
    onSelect: (ids: string[]) => void;
  }[];
  filters?: {
    value: readonly ColumnFilter[];
    onChange: (next: ColumnFilter[]) => void;
  };
}) => {
  const configs = new Map<string, ColumnFilterConfig>();
  for (const column of table.columns) {
    const key =
      column.id ??
      ("accessorKey" in column ? String(column.accessorKey) : undefined);
    if (key && column.meta?.filter) configs.set(key, column.meta.filter);
  }
  const [editing, setEditing] = useState<string | null>(null);
  const config = editing ? configs.get(editing) : undefined;
  const selectedIds = selection ? [...selection.ids] : [];
  const replaceFilter = (field: string, next?: ColumnFilter) => {
    if (!filters) return;
    const remaining = filters.value.filter((filter) => filter.field !== field);
    filters.onChange(next ? [...remaining, next] : remaining);
  };
  const ids = table.items.map(table.getRowId);
  const selected = ids.filter((id) => selection?.ids.has(id)).length;
  const toggle = (targets: string[], checked: boolean) => {
    if (!selection) return;
    const next = new Set(selection.ids);
    for (const id of targets) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    selection.onChange(next);
  };
  return (
    <div className="sd-admin-table">
      {!!filters?.value.length && (
        <div className="okr-table-filters" aria-label={filterText.filters}>
          {filters.value.map((filter) => {
            const config = configs.get(filter.field);
            if (!config) return null;
            const description = filterDescription(config, filter);
            return (
              <div className="okr-filter-chip" key={filter.field}>
                <AppButton
                  size="small"
                  variant="ghost"
                  onClick={() => setEditing(filter.field)}
                >
                  {description}
                </AppButton>
                <AppButton
                  size="small"
                  variant="ghost"
                  aria-label={`${filterText.dismiss} · ${config.label}`}
                  onClick={() => replaceFilter(filter.field)}
                >
                  <X size={14} aria-hidden="true" />
                </AppButton>
              </div>
            );
          })}
        </div>
      )}
      {!!selectedIds.length && !!bulkActions?.length && (
        <div className="okr-table-filters">
          <AppText role="status" variant="caption">
            {filterText.selected(selectedIds.length)}
          </AppText>
          {bulkActions.map(({ label, onSelect, disabled }) => (
            <AppButton
              key={label}
              size="small"
              disabled={disabled || table.busy}
              onClick={() => onSelect(selectedIds)}
            >
              {label}
            </AppButton>
          ))}
        </div>
      )}
      {editing && config && (
        <AppColumnFilterDialog
          key={editing}
          field={editing}
          config={config}
          initial={filters?.value.find((filter) => filter.field === editing)}
          onClose={() => setEditing(null)}
          onApply={(filter) => {
            replaceFilter(editing, filter);
            setEditing(null);
          }}
        />
      )}

      <AppTable
        {...table}
        renderHeaderFilter={(id, label) =>
          filters && configs.has(id) ? (
            <AppButton
              size="small"
              variant="ghost"
              disabled={table.busy}
              aria-label={`${filterText.filter} · ${configs.get(id)?.label}`}
              onClick={() => setEditing(id)}
            >
              {label}
              <ListFilter size={14} aria-hidden="true" />
            </AppButton>
          ) : (
            table.renderHeaderFilter?.(id, label)
          )
        }
        columns={
          selection
            ? [
                {
                  id: "selection",
                  enableSorting: false,
                  header: () => (
                    <AppCheckbox
                      label={
                        <span className="sd-sr-only">{selection.allLabel}</span>
                      }
                      disabled={!ids.length}
                      checked={
                        selected > 0 && selected < ids.length
                          ? "indeterminate"
                          : ids.length > 0 && selected === ids.length
                      }
                      onCheckedChange={(checked) =>
                        toggle(ids, checked === true)
                      }
                    />
                  ),
                  cell: ({ row }) => (
                    <AppCheckbox
                      label={
                        <span className="sd-sr-only">
                          {selection.rowLabel(row.id)}
                        </span>
                      }
                      checked={selection.ids.has(row.id)}
                      onCheckedChange={(checked) =>
                        toggle([row.id], checked === true)
                      }
                    />
                  ),
                },
                ...table.columns,
              ]
            : table.columns
        }
      />
    </div>
  );
};
