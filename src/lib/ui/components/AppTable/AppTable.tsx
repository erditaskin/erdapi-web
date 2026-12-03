"use client";
import { memo, type ReactNode } from "react";
import { ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type Row,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { composition as tr } from "../../../i18n/composition";
import { AppButton } from "../AppButton/AppButton";
import { AppText } from "../AppText/AppText";
type TableRowsProps<T> = {
  rows: Row<T>[];
  columns: ColumnDef<T>[];
  rowClassName?: (item: T) => string | undefined;
};
const TableRowsView = <T,>({ rows, rowClassName }: TableRowsProps<T>) => (
  <>
    {rows.map((row) => (
      <tr key={row.id} className={rowClassName?.(row.original)}>
        {row.getVisibleCells().map((cell) => (
          <td key={cell.id} data-column={cell.column.id}>
            {flexRender(cell.column.columnDef.cell, cell.getContext())}
          </td>
        ))}
      </tr>
    ))}
  </>
);
const TableRows = memo(TableRowsView) as typeof TableRowsView;
export type AppTableProps<T> = {
  items: T[];
  columns: ColumnDef<T>[];
  getRowId: (item: T) => string;
  caption: string;
  rowClassName?: (item: T) => string | undefined;
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  pageSize?: number;
  offline?: boolean;
  busy?: boolean;
  error?: boolean;
  onRetry?: () => void;
  showReadyStatus?: boolean;
  renderHeaderFilter?: (columnId: string, label: ReactNode) => ReactNode;
  renderHeaderHelp?: (columnId: string) => ReactNode;
};
export const AppTable = <T,>({
  items,
  columns,
  getRowId,
  caption,
  rowClassName,
  sorting,
  onSortingChange,
  offline = false,
  busy = false,
  error = false,
  onRetry,
  showReadyStatus = true,
  renderHeaderHelp,
  renderHeaderFilter,
}: AppTableProps<T>) => {
  const table = useReactTable({
    data: items,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    state: { sorting },
    onSortingChange: (updater) =>
      onSortingChange(
        typeof updater === "function" ? updater(sorting) : updater,
      ),
  });
  return (
    <section className="sd-table-region" aria-busy={busy}>
      {busy || offline || error ? (
        <div
          className={
            !showReadyStatus && !offline && !error
              ? "sd-sr-only"
              : "sd-table-status"
          }
          role="status"
        >
          <AppText variant="caption">
            {offline
              ? tr.tables.offline
              : error
                ? tr.tables.error
                : tr.tables.refreshing}
          </AppText>
          {error && onRetry && (
            <AppButton size="small" onClick={onRetry}>
              {tr.tables.retry}
            </AppButton>
          )}
        </div>
      ) : null}
      <div
        className="sd-table-scroll"
        role="region"
        aria-label={caption}
        tabIndex={0}
      >
        <table className="sd-table">
          <caption className="sd-sr-only">{caption}</caption>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const label = flexRender(
                    header.column.columnDef.header,
                    header.getContext(),
                  );
                  const filter = renderHeaderFilter?.(header.column.id, label);
                  return (
                    <th
                      key={header.id}
                      data-column={header.column.id}
                      scope="col"
                      aria-sort={
                        header.column.getIsSorted() === "asc"
                          ? "ascending"
                          : header.column.getIsSorted() === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      <div className="sd-table-heading">
                        {filter}
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <AppButton
                            size="small"
                            variant="ghost"
                            disabled={busy}
                            aria-label={
                              filter
                                ? tr.tables.sort(
                                    String(
                                      header.column.columnDef.header ??
                                        header.column.id,
                                    ),
                                  )
                                : undefined
                            }
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {!filter && label}
                            <span aria-hidden="true">
                              {header.column.getIsSorted() === "asc" ? (
                                <ArrowUp size={14} />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ArrowDown size={14} />
                              ) : (
                                <ChevronsUpDown size={14} />
                              )}
                            </span>
                          </AppButton>
                        ) : (
                          !filter && label
                        )}
                        {renderHeaderHelp?.(header.column.id)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody inert={busy || undefined}>
            <TableRows
              rows={table.getRowModel().rows}
              columns={columns}
              rowClassName={rowClassName}
            />
          </tbody>
        </table>
        {items.length === 0 && (
          <div className="sd-table-empty">
            <AppText as="strong">
              {offline
                ? tr.tables.offline
                : busy
                  ? tr.tables.loading
                  : error
                    ? tr.tables.error
                    : tr.tables.empty}
            </AppText>
            <AppText>
              {offline
                ? ""
                : error
                  ? tr.tables.errorNote
                  : busy
                    ? ""
                    : tr.tables.emptyNote}
            </AppText>
          </div>
        )}
      </div>
    </section>
  );
};
export type {
  ColumnDef as AppTableColumn,
  SortingState as AppTableSorting,
} from "@tanstack/react-table";
