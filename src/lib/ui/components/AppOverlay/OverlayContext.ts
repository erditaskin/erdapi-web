"use client";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useId,
  useRef,
} from "react";
export type OverlayStack = {
  ids: readonly string[];
  register: (id: string, parent: string | null) => void;
  unregister: (id: string) => void;
};
export const OverlayParentContext = createContext<string | null>(null);
export const OverlayStackContext = createContext<OverlayStack | null>(null);
export type AppFormLeaveConfirmation = {
  confirmDelaySeconds?: number;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};
export type OverlayFormState = {
  leaveConfirmation?: AppFormLeaveConfirmation;
  dirty: boolean;
  busy: boolean;
  discard: () => void;
};
export const OverlayFormContext = createContext<{
  update: (id: string, state: OverlayFormState) => void;
  remove: (id: string) => void;
  close: () => void;
} | null>(null);
export const useAppOverlayClose = () => useContext(OverlayFormContext)?.close;
export const useOverlayLayer = (open: boolean) => {
  const stack = useContext(OverlayStackContext);
  const id = useId();
  const parent = useContext(OverlayParentContext);
  const returnFocus = useRef<HTMLElement | null>(null);
  if (!stack) throw new Error("AppOverlayProvider missing");
  const { register, unregister, ids } = stack;
  useLayoutEffect(() => {
    if (!open) return;
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    register(id, parent);
    return () => unregister(id);
  }, [open, id, parent, register, unregister]);
  const index = ids.indexOf(id);
  return {
    id,
    top: ids.at(-1) === id,
    returnFocus,
    style: { zIndex: 1000 + (index >= 0 ? index : ids.length) * 10 },
  };
};

export const useOverlayPopupStyle = () => {
  const parent = useContext(OverlayParentContext);
  const stack = useContext(OverlayStackContext);
  const index = parent ? (stack?.ids.indexOf(parent) ?? -1) : -1;
  return index >= 0 ? { zIndex: 1002 + index * 10 } : undefined;
};
