"use client";
import { useEffect, useRef, useState } from "react";
import { AppInput, type AppInputProps } from "../AppInput/AppInput";
import { useDebouncedCallback } from "../../lib/useDebouncedCallback";
export type AppSearchInputProps = Omit<
  AppInputProps,
  "value" | "defaultValue" | "type" | "onValueChange"
> & {
  value: string;
  onSearch: (value: string) => void;
  delay?: number;
};
/** Draft lives here: list/router/query owners only observe committed searches. */
export const AppSearchInput = ({
  value,
  onSearch,
  delay = 400,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: AppSearchInputProps) => {
  const [draft, setDraft] = useState(value),
    composing = useRef(false);
  const commit = (next: string) => {
    if (next !== value) onSearch(next);
  };
  const { schedule, flush, cancel } = useDebouncedCallback(commit, delay);
  useEffect(() => {
    cancel();
    setDraft(value);
  }, [value, cancel]);
  return (
    <AppInput
      {...props}
      type="search"
      value={draft}
      onValueChange={(next) => {
        setDraft(next);
        if (composing.current) return;
        if (next === "") flush(next);
        else schedule(next);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          !event.defaultPrevented &&
          event.key === "Enter" &&
          !event.nativeEvent.isComposing &&
          !composing.current
        ) {
          event.preventDefault();
          flush(draft);
        }
      }}
      onCompositionStart={(event) => {
        composing.current = true;
        cancel();
        onCompositionStart?.(event);
      }}
      onCompositionEnd={(event) => {
        composing.current = false;
        schedule(event.currentTarget.value);
        onCompositionEnd?.(event);
      }}
    />
  );
};
