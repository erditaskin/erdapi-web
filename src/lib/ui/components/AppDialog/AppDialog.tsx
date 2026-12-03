"use client";
import { Dialog } from "radix-ui";
import { useCallback, useMemo, useState, useRef, type ReactNode } from "react";
import { AppOverlayFrame } from "../AppOverlay/AppOverlayFrame";
import {
  OverlayFormContext,
  OverlayParentContext,
  useOverlayLayer,
  type OverlayFormState,
} from "../AppOverlay/OverlayContext";
import { AppConfirm } from "../AppConfirm/AppConfirm";
import { AppTitle } from "../AppTitle/AppTitle";
import { AppText } from "../AppText/AppText";
import { composition as tr } from "../../../i18n/composition";
export type AppDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  trigger?: ReactNode;
  size?: "small" | "compact" | "large" | "wide" | "fullscreen";
  closeOnOutside?: boolean;
  closeDisabled?: boolean;
  unsavedChanges?: boolean;
  onDiscard?: () => void;
};
export type AppOverlaySurfaceProps = AppDialogProps & {
  variant?: "dialog" | "drawer" | "floating";
  side?: "left" | "right";
};
export const AppOverlaySurface = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  trigger,
  size = "compact",
  variant = "dialog",
  side = "right",
  closeOnOutside = true,
  closeDisabled = false,
  unsavedChanges = false,
  onDiscard,
}: AppOverlaySurfaceProps) => {
  const layer = useOverlayLayer(open);
  const [forms, setForms] = useState<Record<string, OverlayFormState>>({});
  const [confirmClose, setConfirmClose] = useState(false);
  const closeOrigin = useRef<HTMLElement | null>(null);
  const update = useCallback(
    (id: string, state: OverlayFormState) =>
      setForms((current) =>
        current[id]?.dirty === state.dirty &&
        current[id]?.busy === state.busy &&
        current[id]?.discard === state.discard &&
        current[id]?.leaveConfirmation === state.leaveConfirmation
          ? current
          : { ...current, [id]: state },
      ),
    [],
  );
  const remove = useCallback(
    (id: string) =>
      setForms((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      }),
    [],
  );
  const busy = closeDisabled || Object.values(forms).some((form) => form.busy);
  const dirty =
    unsavedChanges || Object.values(forms).some((form) => form.dirty);
  const custom = Object.values(forms).find(
    (form) => form.dirty,
  )?.leaveConfirmation;
  const close = useCallback(() => {
    if (busy) return;
    if (dirty) {
      closeOrigin.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setConfirmClose(true);
    } else onOpenChange(false);
  }, [busy, dirty, onOpenChange]);
  const context = useMemo(
    () => ({ update, remove, close }),
    [update, remove, close],
  );
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true);
        else close();
      }}
    >
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="sd-overlay-backdrop" style={layer.style} />
        <Dialog.Content
          className="sd-overlay-panel"
          data-variant={variant}
          data-side={variant === "drawer" ? side : undefined}
          data-size={size}
          style={{ zIndex: layer.style.zIndex + 1 }}
          onCloseAutoFocus={(event) => {
            if (!trigger && layer.returnFocus.current?.isConnected) {
              event.preventDefault();
              const target = layer.returnFocus.current;
              requestAnimationFrame(() => {
                if (
                  target.isConnected &&
                  !target.closest('[aria-hidden="true"]')
                )
                  target.focus({ preventScroll: true });
              });
            }
          }}
          onEscapeKeyDown={(event) => {
            if (busy || !layer.top) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (busy || !closeOnOutside || !layer.top) event.preventDefault();
          }}
        >
          <OverlayParentContext.Provider value={layer.id}>
            <OverlayFormContext.Provider value={context}>
              <AppOverlayFrame
                heading={
                  <Dialog.Title asChild>
                    <AppTitle as="h2" size="section">
                      {title}
                    </AppTitle>
                  </Dialog.Title>
                }
                description={
                  <Dialog.Description asChild>
                    <AppText className={description ? undefined : "sd-sr-only"}>
                      {description ?? title}
                    </AppText>
                  </Dialog.Description>
                }
                footer={footer}
                onClose={close}
                closeDisabled={busy}
              >
                {children}
              </AppOverlayFrame>
              <AppConfirm
                returnFocusRef={closeOrigin}
                open={confirmClose}
                onOpenChange={setConfirmClose}
                title={custom?.title ?? tr.overlays.discardTitle}
                description={
                  custom?.description ?? tr.overlays.discardDescription
                }
                confirmLabel={custom?.confirmLabel ?? tr.overlays.discard}
                cancelLabel={custom?.cancelLabel ?? tr.overlays.keepEditing}
                onConfirm={() => {
                  Object.values(forms).forEach((form) => form.discard());
                  onDiscard?.();
                  setConfirmClose(false);
                  onOpenChange(false);
                }}
              />
            </OverlayFormContext.Provider>
          </OverlayParentContext.Provider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
export const AppDialog = (props: AppDialogProps) => (
  <AppOverlaySurface {...props} />
);
