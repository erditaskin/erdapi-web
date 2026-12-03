"use client";
import { useOverlayPopupStyle } from "../AppOverlay/OverlayContext";
import { useRef, useState, useEffect, type ReactNode } from "react";
import { Popover } from "radix-ui";
import { composition as tr } from "../../../i18n/composition";
import { AppButton, type AppButtonProps } from "../AppButton/AppButton";
export type AppHintProps = {
  children: ReactNode;
  content: ReactNode;
  label: string;
  asChild?: boolean;
  showClose?: boolean;
  openDelay?: number;
  touchHold?: boolean;
  triggerVariant?: AppButtonProps["variant"];
};
export const AppHint = ({
  children,
  content,
  label,
  asChild = false,
  showClose = true,
  openDelay = 0,
  touchHold = false,
  triggerVariant = "secondary",
}: AppHintProps) => {
  const popupStyle = useOverlayPopupStyle();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoringFocus = useRef(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const touchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const cancelTouch = () => clearTimeout(touchTimer.current);
  const cancel = () => clearTimeout(timer.current);
  const show = () => {
    cancel();
    setOpen(true);
  };
  const scheduleShow = () => {
    cancel();
    timer.current = setTimeout(() => setOpen(true), openDelay);
  };
  const hide = () => {
    cancel();
    timer.current = setTimeout(() => {
      if (!contentRef.current?.contains(document.activeElement)) setOpen(false);
    }, 150);
  };
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(touchTimer.current);
    },
    [],
  );
  return (
    <span className="sd-hint-anchor">
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <AppButton
            ref={triggerRef}
            asChild={asChild}
            size="small"
            variant={triggerVariant}
            aria-label={label}
            onPointerDown={(event) => {
              if (!touchHold || event.pointerType !== "touch") return;
              held.current = false;
              cancelTouch();
              touchTimer.current = setTimeout(() => {
                held.current = true;
                show();
              }, 450);
            }}
            onPointerUp={cancelTouch}
            onPointerCancel={cancelTouch}
            onPointerMove={cancelTouch}
            onClickCapture={(event) => {
              if (!held.current) return;
              held.current = false;
              event.preventDefault();
              event.stopPropagation();
            }}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") scheduleShow();
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") hide();
            }}
            onFocus={() => {
              if (restoringFocus.current) {
                restoringFocus.current = false;
                return;
              }
              show();
            }}
            onBlur={hide}
            onClick={(event) => {
              event.preventDefault();
              if (asChild) setOpen(false);
              else show();
            }}
          >
            {children}
          </AppButton>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            style={popupStyle}
            ref={contentRef}
            className="sd-menu sd-hint"
            onFocusCapture={cancel}
            onBlurCapture={hide}
            align="start"
            sideOffset={8}
            collisionPadding={12}
            aria-label={label}
            onPointerEnter={cancel}
            onPointerLeave={(event) => {
              if (event.pointerType !== "touch") hide();
            }}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (
                document.activeElement === document.body ||
                contentRef.current?.contains(document.activeElement)
              ) {
                restoringFocus.current = true;
                triggerRef.current?.focus();
              }
            }}
          >
            <div className="sd-hint-content">{content}</div>
            {showClose && (
              <div className="sd-hint-actions">
                <Popover.Close asChild>
                  <AppButton size="small">{tr.forms.hintClose}</AppButton>
                </Popover.Close>
              </div>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </span>
  );
};
