"use client";
import { Slot } from "radix-ui";
import type { ComponentPropsWithRef } from "react";
export type AppLinkProps = ComponentPropsWithRef<"a"> & {
  asChild?: boolean;
  "data-variant"?: string;
  variant?: "text" | "brand";
  disabled?: boolean;
};
export const AppLink = ({
  asChild = false,
  variant = "text",
  disabled = false,
  className = "",
  onClick,
  onClickCapture,
  ...props
}: AppLinkProps) => {
  const Element = asChild ? Slot.Root : "a";
  return (
    <Element
      {...props}
      className={`sd-link ${className}`}
      data-variant={props["data-variant"] ?? variant}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : props.tabIndex}
      onClickCapture={(event) => {
        if (disabled) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClickCapture?.(event);
      }}
      onClick={(event) => {
        if (disabled) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClick?.(event);
      }}
    />
  );
};
