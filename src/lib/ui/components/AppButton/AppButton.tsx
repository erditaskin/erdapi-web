"use client";
import { Slot } from "radix-ui";
import type { ComponentPropsWithRef, ReactNode } from "react";
export type AppButtonProps = ComponentPropsWithRef<"button"> & {
  asChild?: boolean;
  variant?: "primary" | "secondary" | "ghost";
  size?: "small" | "compact" | "large";
  loading?: boolean;
  responsiveIcon?: ReactNode;
};
export const AppButton = ({
  asChild = false,
  variant = "secondary",
  size = "compact",
  loading = false,
  responsiveIcon,
  children,
  disabled = false,
  className = "",
  onClick,
  onClickCapture,
  type = "button",
  ...props
}: AppButtonProps) => {
  const Element = asChild ? Slot.Root : "button";
  const unavailable = disabled || loading;
  return (
    <Element
      {...props}
      className={`sd-button ${responsiveIcon ? "sd-table-action" : ""} ${className}`}
      aria-label={
        props["aria-label"] ??
        (responsiveIcon && typeof children === "string" ? children : undefined)
      }
      title={
        props.title ??
        (responsiveIcon && typeof children === "string" ? children : undefined)
      }
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      aria-disabled={unavailable || undefined}
      disabled={asChild ? undefined : unavailable}
      type={asChild ? undefined : type}
      onClickCapture={(event) => {
        if (unavailable) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClickCapture?.(event);
      }}
      onClick={(event) => {
        if (unavailable) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClick?.(event);
      }}
    >
      {responsiveIcon ? (
        <>
          <span className="sd-table-action-icon" aria-hidden="true">
            {responsiveIcon}
          </span>
          <span className="sd-table-action-label">{children}</span>
        </>
      ) : (
        children
      )}
    </Element>
  );
};
