"use client";
import { useEffect, useRef } from "react";
import { composition as tr } from "../../../i18n/composition";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AppButton } from "../AppButton/AppButton";
import { AppSelect } from "../AppSelect/AppSelect";
import { AppText } from "../AppText/AppText";
export type AppPaginationProps = {
  page: number;
  pageSize: number;
  pageSizeOptions?: readonly number[];
  total: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};
/** The page controls in focus order; a fallback after a boundary disables the one that was used. */
const ACTIONS = ["first", "previous", "next", "last"] as const;
type PageAction = (typeof ACTIONS)[number];
export const AppPagination = ({
  page,
  pageSize,
  total,
  pageSizeOptions = [10, 25, 50],
  disabled = false,
  onPageChange,
  onPageSizeChange,
}: AppPaginationProps) => {
  const count = Math.max(1, Math.ceil(total / pageSize));
  // A disabled <button> loses focus: while the next page loads (`disabled`) or once a boundary disables the
  // control that was used, keyboard focus would fall to <body>. Return it to the same control when it is
  // usable again, else to an enabled one nearest in focus order, else to the navigation itself.
  const nav = useRef<HTMLElement>(null),
    used = useRef<PageAction | "size" | null>(null);
  useEffect(() => {
    const action = used.current;
    if (disabled || !action) return;
    used.current = null;
    if (document.activeElement !== document.body) return;
    if (action === "size") {
      nav.current
        ?.querySelector<HTMLElement>(".sd-pagination-size [role='combobox']")
        ?.focus({ preventScroll: true });
      return;
    }
    const control = (name: PageAction) =>
      nav.current?.querySelector<HTMLButtonElement>(
        `[data-page-action="${name}"]:not(:disabled)`,
      );
    const order = ACTIONS.indexOf(action);
    const nearest = [...ACTIONS].sort(
      (a, b) =>
        Math.abs(ACTIONS.indexOf(a) - order) -
        Math.abs(ACTIONS.indexOf(b) - order),
    );
    (nearest.map(control).find(Boolean) ?? nav.current)?.focus({
      preventScroll: true,
    });
  }, [disabled, page, count, pageSize]);
  const go = (action: PageAction, target: number) => {
    used.current = action;
    onPageChange(target);
  };
  return (
    <nav
      ref={nav}
      tabIndex={-1}
      className="sd-pagination"
      aria-label={tr.tables.pagination}
    >
      <AppText variant="caption">
        {tr.tables.range(
          total ? (page - 1) * pageSize + 1 : 0,
          Math.min(page * pageSize, total),
          total,
        )}
      </AppText>
      <div className="sd-pagination-size">
        <AppSelect
          label={tr.tables.pageSize}
          placeholder={tr.tables.pageSize}
          value={String(pageSize)}
          options={pageSizeOptions.map((value) => ({
            value: String(value),
            label: String(value),
          }))}
          disabled={disabled}
          onValueChange={(value) => {
            used.current = "size";
            onPageSizeChange(Number(value));
          }}
        />
      </div>
      <div className="sd-pagination-controls">
        <AppButton
          size="small"
          data-page-action="first"
          disabled={disabled || page <= 1}
          onClick={() => go("first", 1)}
        >
          {tr.tables.first}
        </AppButton>
        <AppButton
          size="small"
          data-page-action="previous"
          disabled={disabled || page <= 1}
          aria-label={tr.tables.previous}
          onClick={() => go("previous", page - 1)}
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </AppButton>
        <AppText as="span" variant="caption" aria-live="polite">
          {tr.tables.page(page, count)}
        </AppText>
        <AppButton
          size="small"
          data-page-action="next"
          disabled={disabled || page >= count}
          aria-label={tr.tables.next}
          onClick={() => go("next", page + 1)}
        >
          <ArrowRight size={16} aria-hidden="true" />
        </AppButton>
        <AppButton
          size="small"
          data-page-action="last"
          disabled={disabled || page >= count}
          onClick={() => go("last", count)}
        >
          {tr.tables.last}
        </AppButton>
      </div>
    </nav>
  );
};
