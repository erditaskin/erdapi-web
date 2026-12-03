import type { RowData } from "@tanstack/react-table";
import { useState } from "react";
import { locale } from "../../../i18n/locale";
import { formatCalendarDate } from "../../../i18n/format";
import { AppButton } from "../AppButton/AppButton";
import { AppInput } from "../AppInput/AppInput";
import { AppModal } from "../AppModal/AppModal";
import { AppSelect } from "../AppSelect/AppSelect";
import { AppText } from "../AppText/AppText";

export type FilterOperator = "contains" | "eq" | "gte" | "lte" | "between";
export type ColumnFilter = {
  field: string;
  operator: FilterOperator;
  value: string;
  to?: string;
};
export type ColumnFilterConfig =
  | {
      label: string;
      filterType: "text";
      operators?: readonly ("contains" | "eq")[];
    }
  | {
      label: string;
      filterType: "date" | "number";
      operators?: readonly ("eq" | "gte" | "lte" | "between")[];
    }
  | {
      label: string;
      filterType: "select";
      options: readonly { value: string; label: string }[];
    };

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Declaration merging mirrors the library signature.
  interface ColumnMeta<TData extends RowData, TValue> {
    filter?: ColumnFilterConfig;
  }
}

export const filterText = {
  tr: {
    contains: "İçerir",
    eq: "Eşittir",
    gte: "En az",
    lte: "En çok",
    between: "Arasında",
    dismiss: "Filtreyi kaldır",
    apply: "Uygula",
    filters: "Aktif filtreler",
    operator: "Koşul",
    value: "Değer",
    to: "Bitiş",
    invalid: "Geçerli bir değer veya aralık girin.",
    filter: "Filtrele",
    selected: (count: number) => `${count} kayıt seçildi`,
  },
  en: {
    contains: "Contains",
    eq: "Equals",
    gte: "At least",
    lte: "At most",
    between: "Between",
    dismiss: "Remove filter",
    apply: "Apply",
    filters: "Active filters",
    operator: "Operator",
    value: "Value",
    to: "End",
    invalid: "Enter a valid value or range.",
    filter: "Filter",
    selected: (count: number) => `${count} selected`,
  },
}[locale];

export const filterDescription = (
  config: ColumnFilterConfig,
  filter: ColumnFilter,
) => {
  const display = (value: string) =>
    config.filterType === "select"
      ? (config.options.find((option) => option.value === value)?.label ??
        value)
      : config.filterType === "date"
        ? formatCalendarDate(value)
        : value;
  return `${config.label} · ${filterText[filter.operator]} ${display(filter.value)}${filter.to ? ` – ${display(filter.to)}` : ""}`;
};

export const AppColumnFilterDialog = ({
  field,
  config,
  initial,
  onApply,
  onClose,
}: {
  field: string;
  config: ColumnFilterConfig;
  initial?: ColumnFilter;
  onApply: (filter: ColumnFilter) => void;
  onClose: () => void;
}) => {
  const operators: readonly FilterOperator[] =
    config.filterType === "select"
      ? ["eq"]
      : (config.operators ??
        (config.filterType === "text"
          ? ["contains", "eq"]
          : ["eq", "gte", "lte", "between"]));
  const [operator, setOperator] = useState<FilterOperator>(
    initial?.operator ?? operators[0] ?? "eq",
  );
  const [value, setValue] = useState(initial?.value ?? "");
  const [to, setTo] = useState(initial?.to ?? "");
  const [invalid, setInvalid] = useState(false);
  const submit = () => {
    const from = value.trim();
    const end = to.trim();
    const comparable = (raw: string) =>
      config.filterType === "number" ? Number(raw) : raw;
    if (
      !from ||
      (config.filterType === "number" && !Number.isFinite(Number(from))) ||
      (operator === "between" &&
        (!end ||
          (config.filterType === "number" && !Number.isFinite(Number(end))) ||
          comparable(from) > comparable(end)))
    ) {
      setInvalid(true);
      return;
    }
    onApply({
      field,
      operator,
      value: from,
      ...(operator === "between" ? { to: end } : {}),
    });
  };
  return (
    <AppModal
      open
      title={`${filterText.filter} · ${config.label}`}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <form
        className="okr-form-stack"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {operators.length > 1 && (
          <AppSelect
            value={operator}
            onValueChange={(value) => setOperator(value as FilterOperator)}
            label={filterText.operator}
            placeholder={filterText.operator}
            options={operators.map((value) => ({
              value,
              label: filterText[value],
            }))}
          />
        )}
        {config.filterType === "select" ? (
          <AppSelect
            value={value}
            onValueChange={setValue}
            options={config.options}
            label={config.label}
            placeholder={config.label}
          />
        ) : (
          <AppInput
            value={value}
            onValueChange={setValue}
            required
            type={config.filterType}
            label={filterText.value}
            maxLength={120}
            step={config.filterType === "number" ? "any" : undefined}
          />
        )}
        {operator === "between" && config.filterType !== "select" && (
          <AppInput
            value={to}
            onValueChange={setTo}
            required
            type={config.filterType}
            label={filterText.to}
            step={config.filterType === "number" ? "any" : undefined}
          />
        )}
        {invalid && <AppText role="alert">{filterText.invalid}</AppText>}
        <div>
          <AppButton variant="primary" type="submit">
            {filterText.apply}
          </AppButton>
        </div>
      </form>
    </AppModal>
  );
};
