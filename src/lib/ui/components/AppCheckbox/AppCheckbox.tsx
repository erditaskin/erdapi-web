"use client";
import { Checkbox } from "radix-ui";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { Check } from "lucide-react";
import { AppField } from "../AppField/AppField";
import { useAppField } from "../../lib/useAppField";
export type AppCheckboxProps = ComponentPropsWithRef<typeof Checkbox.Root> & {
  label: ReactNode;
  hint?: string;
  error?: string;
};
export const AppCheckbox = ({
  label,
  hint,
  error,
  id,
  className = "",
  ...props
}: AppCheckboxProps) => {
  const field = useAppField(id);
  return (
    <AppField
      id={field.id}
      label={label}
      hint={hint}
      error={error}
      layout="inline"
    >
      <Checkbox.Root
        {...props}
        id={field.id}
        className={`sd-checkbox ${className}`}
        aria-describedby={field.descriptionId}
        aria-invalid={!!error || undefined}
      >
        <Checkbox.Indicator>
          <Check size={14} />
        </Checkbox.Indicator>
      </Checkbox.Root>
    </AppField>
  );
};
