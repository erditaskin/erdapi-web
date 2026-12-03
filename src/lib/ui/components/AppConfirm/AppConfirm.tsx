"use client";
import { AlertDialog } from "radix-ui";
import {
  useState,
  useRef,
  useEffect,
  type RefObject,
  type ReactNode,
} from "react";
import { AppOverlayFrame } from "../AppOverlay/AppOverlayFrame";
import { useOverlayLayer } from "../AppOverlay/OverlayContext";
import { AppButton } from "../AppButton/AppButton";
import { AppTitle } from "../AppTitle/AppTitle";
import { AppText } from "../AppText/AppText";
import { composition as tr } from "../../../i18n/composition";
export type AppConfirmProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmDisabled?: boolean;
  /** Optional intent-specific delay; normal confirmations retain immediate activation. */
  confirmDelaySeconds?: number;
  onConfirm: (signal: AbortSignal) => void | Promise<void>;
  returnFocusRef?: RefObject<HTMLElement | null>;
};
export const AppConfirm = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = tr.overlays.confirm,
  cancelLabel = tr.overlays.cancel,
  onConfirm,
  confirmDisabled = false,
  confirmDelaySeconds = 0,
  returnFocusRef,
}: AppConfirmProps) => {
  const layer = useOverlayLayer(open);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const request = useRef<AbortController | null>(null);
  const locked = useRef(false),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      request.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (open) setError(false);
  }, [open]);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!open || confirmDelaySeconds <= 0) {
      setRemaining(0);
      return;
    }
    const deadline = performance.now() + confirmDelaySeconds * 1000;
    setRemaining(confirmDelaySeconds);
    const timer = setInterval(
      () =>
        setRemaining(
          Math.max(0, Math.ceil((deadline - performance.now()) / 1000)),
        ),
      100,
    );
    return () => clearInterval(timer);
  }, [open, confirmDelaySeconds]);
  const confirm = async () => {
    if (locked.current || confirmDisabled || remaining > 0) return;
    locked.current = true;
    setBusy(true);
    setError(false);
    const controller = new AbortController();
    request.current = controller;
    try {
      await onConfirm(controller.signal);
      if (mounted.current) onOpenChange(false);
    } catch {
      if (mounted.current && !controller.signal.aborted) setError(true);
    } finally {
      request.current = null;
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay
          className="sd-overlay-backdrop"
          style={layer.style}
        />
        <AlertDialog.Content
          className="sd-overlay-panel"
          data-variant="dialog"
          data-size="small"
          style={{ zIndex: layer.style.zIndex + 1 }}
          onCloseAutoFocus={(event) => {
            const target = returnFocusRef?.current ?? layer.returnFocus.current;
            if (target?.isConnected) {
              event.preventDefault();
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
        >
          <AppOverlayFrame
            heading={
              <AlertDialog.Title asChild>
                <AppTitle as="h2" size="section">
                  {title}
                </AppTitle>
              </AlertDialog.Title>
            }
            description={
              description && (
                <AlertDialog.Description asChild>
                  <AppText as="div">{description}</AppText>
                </AlertDialog.Description>
              )
            }
            footer={
              <>
                <AlertDialog.Cancel asChild>
                  <AppButton disabled={busy}>{cancelLabel}</AppButton>
                </AlertDialog.Cancel>
                <AppButton
                  variant="primary"
                  loading={busy}
                  disabled={confirmDisabled || remaining > 0}
                  onClick={() => {
                    void confirm();
                  }}
                >
                  {remaining > 0
                    ? `${confirmLabel} (${remaining})`
                    : confirmLabel}
                </AppButton>
              </>
            }
          >
            {error ? (
              <AppText role="alert" className="sd-field-error">
                {tr.overlays.actionError}
              </AppText>
            ) : null}
          </AppOverlayFrame>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
};
