"use client";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { useAppField } from "../../lib/useAppField";
import { AppField } from "../AppField/AppField";
export type AppInputProps = Omit<ComponentPropsWithRef<"input">, "size"> & {
  label: string;
  hint?: string;
  error?: string;
  size?: "small" | "compact" | "large";
  endAdornment?: ReactNode;
  onValueChange?: (value: string) => void;
};
export const AppInput = ({
  label,
  hint,
  error,
  size = "compact",
  endAdornment,
  onValueChange,
  onChange,
  id,
  className = "",
  ...props
}: AppInputProps) => {
  const field = useAppField(id);
  return (
    <AppField id={field.id} label={label} hint={hint} error={error}>
      <div className="sd-input-wrap">
        <input
          {...props}
          id={field.id}
          className={`sd-input ${className}`}
          data-size={size}
          data-adornment={!!endAdornment || undefined}
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={[props["aria-describedby"], field.descriptionId]
            .filter(Boolean)
            .join(" ")}
          onChange={(event) => {
            onChange?.(event);
            if (!event.defaultPrevented)
              onValueChange?.(event.currentTarget.value);
          }}
        />
        {endAdornment ? (
          <div className="sd-input-adornment">{endAdornment}</div>
        ) : null}
      </div>
    </AppField>
  );
};
