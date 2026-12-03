import { useQuery } from "@tanstack/react-query";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useState } from "react";
import { admin, type AdminRow, type Resource } from "../../lib/data/admin";
import { copy, dateLabel, statusLabel } from "../../lib/i18n/admin";
import {
  AppAdminTable,
  AppRowActions,
} from "../../lib/ui/components/AppAdminTable/AppAdminTable";
import { AppFullscreenModal } from "../../lib/ui/components/AppModal/AppModal";
import { AppPagination } from "../../lib/ui/components/AppPagination/AppPagination";
import { AppSearchInput } from "../../lib/ui/components/AppSearchInput/AppSearchInput";
import type { ColumnFilter } from "../../lib/ui/components/AppTableFilters/AppTableFilters";
import { AppTableToolbar } from "../../lib/ui/components/AppTableToolbar/AppTableToolbar";
import { AppText } from "../../lib/ui/components/AppText/AppText";

const textFilter = (label: string) => ({
  filter: { label, filterType: "text" as const },
});
const choices = (label: string, values: string[]) => ({
  filter: {
    label,
    filterType: "select" as const,
    options: values.map((value) => ({ value, label: statusLabel(value) })),
  },
});

const byResource: Record<Resource, ColumnDef<AdminRow>[]> = {
  users: [
    {
      accessorKey: "name",
      header: copy.name,
      meta: textFilter(copy.name),
      cell: ({ row }) => row.original.name ?? "—",
    },
    {
      accessorKey: "email",
      header: copy.email,
      meta: textFilter(copy.email),
      enableSorting: false,
      cell: ({ row }) => row.original.email ?? "—",
    },
    {
      accessorKey: "kind",
      header: copy.account,
      meta: choices(copy.account, ["guest", "registered"]),
      enableSorting: false,
      cell: ({ row }) => statusLabel(row.original.kind),
    },
    {
      accessorKey: "status",
      header: copy.status,
      meta: choices(copy.status, ["active", "deleted", "deleting"]),
      cell: ({ row }) => statusLabel(row.original.status),
    },
    {
      accessorKey: "date",
      header: copy.created,
      cell: ({ row }) => dateLabel(row.original.date),
    },
    { accessorKey: "id", header: copy.id, meta: textFilter(copy.id) },
  ],
  sessions: [
    { accessorKey: "owner", header: copy.owner, meta: textFilter(copy.owner) },
    {
      accessorKey: "status",
      header: copy.status,
      meta: choices(copy.status, ["valid", "expired", "revoked", "inactive"]),
      cell: ({ row }) => statusLabel(row.original.status),
    },
    {
      accessorKey: "date",
      header: copy.seen,
      cell: ({ row }) => dateLabel(row.original.date),
    },
    {
      accessorKey: "expires",
      header: copy.expires,
      cell: ({ row }) => dateLabel(row.original.expires),
    },
    { accessorKey: "id", header: copy.id, meta: textFilter(copy.id) },
  ],
  saves: [
    { accessorKey: "owner", header: copy.owner, meta: textFilter(copy.owner) },
    { accessorKey: "revision", header: copy.revision },
    {
      accessorKey: "date",
      header: copy.updated,
      cell: ({ row }) => dateLabel(row.original.date),
    },
  ],
};

export const RecordsPanel = ({
  appId,
  resource,
}: {
  appId: string;
  resource: Resource;
}) => {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ColumnFilter[]>([]);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "date", desc: true },
  ]);
  const [record, setRecord] = useState<string | null>(null);
  const options = {
    search,
    filters: JSON.stringify(filters),
    page: String(page),
    size: String(size),
    sort: sorting[0]?.id ?? "date",
    direction: sorting[0]?.desc === false ? "asc" : "desc",
  };
  const result = useQuery({
    queryKey: ["admin", appId, resource, options],
    queryFn: ({ signal }) => admin.list(appId, resource, options, signal),
  });
  const detail = useQuery({
    queryKey: ["admin", appId, "save-detail", record],
    enabled: record !== null,
    queryFn: ({ signal }) => admin.save(appId, record ?? "", signal),
  });
  const columns =
    resource === "saves"
      ? [
          ...byResource.saves,
          {
            id: "actions",
            enableSorting: false,
            cell: ({ row }) => (
              <AppRowActions
                label={copy.detail}
                items={[
                  {
                    id: "detail",
                    label: copy.detail,
                    onSelect: () => setRecord(row.original.id),
                  },
                ]}
              />
            ),
          } satisfies ColumnDef<AdminRow>,
        ]
      : byResource[resource];

  return (
    <>
      <AppTableToolbar>
        <AppSearchInput
          label={copy.search}
          value={search}
          maxLength={200}
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </AppTableToolbar>
      <AppAdminTable
        items={result.data?.items ?? []}
        columns={columns}
        getRowId={(row) => row.id}
        caption={copy[resource]}
        filters={{
          value: filters,
          onChange: (value) => {
            setFilters(value);
            setPage(1);
          },
        }}
        sorting={sorting}
        onSortingChange={(value) => {
          setSorting(value.slice(0, 1));
          setPage(1);
        }}
        busy={result.isFetching}
        error={result.isError}
        onRetry={() => void result.refetch()}
      />
      <AppPagination
        page={page}
        pageSize={size}
        total={result.data?.total ?? 0}
        disabled={result.isFetching}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setSize(value);
          setPage(1);
        }}
      />
      <AppFullscreenModal
        open={record !== null}
        title={copy.detail}
        description={record ?? ""}
        onOpenChange={(open) => {
          if (!open) setRecord(null);
        }}
      >
        {detail.isPending ? (
          <AppText role="status">{copy.loading}</AppText>
        ) : detail.isError ? (
          <AppText role="alert">{copy.detailsError}</AppText>
        ) : (
          <pre className="evopanel-save">
            {JSON.stringify(detail.data.payload, null, 2)}
          </pre>
        )}
      </AppFullscreenModal>
    </>
  );
};
