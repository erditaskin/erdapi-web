import type { ReactNode } from "react";
import { AppText } from "../AppText/AppText";
export type AppFieldProps = {
  id: string;
  label: ReactNode;
  hint?: string;
  error?: string;
  children: ReactNode;
  group?: boolean;
  layout?: "stacked" | "inline";
};
export const AppField = ({
  id,
  label,
  hint,
  error,
  children,
  group = false,
  layout = "stacked",
}: AppFieldProps) => {
  const Label = group ? "span" : "label";
  return (
    <div className="sd-field" data-layout={layout}>
      {layout === "inline" ? children : null}
      <Label
        className="sd-field-label"
        id={`${id}-label`}
        htmlFor={group ? undefined : id}
      >
        {label}
      </Label>
      {layout === "stacked" ? children : null}
      <div
        className="sd-field-description"
        id={`${id}-description`}
        aria-live="polite"
      >
        <AppText
          variant="caption"
          className={error ? "sd-field-error" : undefined}
        >
          {error ?? hint ?? ""}
        </AppText>
      </div>
    </div>
  );
};
