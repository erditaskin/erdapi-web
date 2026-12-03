"use client";
import { useOverlayPopupStyle } from "../AppOverlay/OverlayContext";
import { Select } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentPropsWithRef } from "react";
import { AppField } from "../AppField/AppField";
import { useAppField } from "../../lib/useAppField";
export type AppOption = { value: string; label: string; disabled?: boolean };
export type AppSelectProps = Omit<
  ComponentPropsWithRef<typeof Select.Trigger>,
  "children" | "onChange"
> & {
  label: string;
  placeholder: string;
  options: readonly AppOption[];
  hint?: string;
  error?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};
export const AppSelect = ({
  label,
  placeholder,
  options,
  hint,
  error,
  name,
  value,
  defaultValue,
  onValueChange,
  id,
  className = "",
  ...props
}: AppSelectProps) => {
  const popupStyle = useOverlayPopupStyle();
  const field = useAppField(id);
  return (
    <AppField id={field.id} label={label} hint={hint} error={error}>
      <Select.Root
        name={name}
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={props.disabled}
      >
        <Select.Trigger
          {...props}
          id={field.id}
          className={`sd-input sd-select-trigger ${className}`}
          aria-invalid={!!error || undefined}
          aria-describedby={[props["aria-describedby"], field.descriptionId]
            .filter(Boolean)
            .join(" ")}
        >
          <Select.Value placeholder={placeholder} />
          <Select.Icon>
            <ChevronDown size={16} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            style={popupStyle}
            className="sd-menu sd-select-content"
            position="popper"
            sideOffset={6}
          >
            <Select.Viewport>
              {options.map((option) => (
                <Select.Item
                  className="sd-menu-item sd-select-item"
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check size={14} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </AppField>
  );
};
