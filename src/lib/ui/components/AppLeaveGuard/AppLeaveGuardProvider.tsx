"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LeaveGuardContext } from "./LeaveGuardContext";
import { AppConfirm } from "../AppConfirm/AppConfirm";
import type { OverlayFormState } from "../AppOverlay/OverlayContext";
import { composition as tr } from "../../../i18n/composition";
type ScopedForm = OverlayFormState & { scope?: string };

export const AppLeaveGuardProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const registry = useRef(new Map<string, ScopedForm>());
  const [states, setStates] = useState<readonly ScopedForm[]>([]);
  const [open, setOpen] = useState(false);
  const decision = useRef<((allowed: boolean) => void) | null>(null);
  const scopeRef = useRef<string | undefined>(undefined);
  const origin = useRef<HTMLElement | null>(null);
  const update = useCallback((id: string, state: ScopedForm) => {
    const old = registry.current.get(id);
    if (
      old?.dirty === state.dirty &&
      old?.scope === state.scope &&
      old?.busy === state.busy &&
      old?.discard === state.discard &&
      old?.leaveConfirmation === state.leaveConfirmation
    )
      return;
    registry.current.set(id, state);
    setStates([...registry.current.values()]);
  }, []);
  const remove = useCallback((id: string) => {
    if (registry.current.delete(id)) setStates([...registry.current.values()]);
  }, []);
  const isBlocked = useCallback(
    () =>
      [...registry.current.values()].some((state) => state.dirty || state.busy),
    [],
  );
  const finish = useCallback((allowed: boolean) => {
    const resolve = decision.current;
    if (!resolve) return;
    const scope = scopeRef.current;
    const matches = (state: ScopedForm) =>
      scope === undefined || state.scope === scope;
    if (
      allowed &&
      [...registry.current.values()].some(
        (state) => matches(state) && state.busy,
      )
    )
      return;
    if (allowed) {
      registry.current.forEach((state, id) => {
        if (matches(state) && state.dirty) {
          state.discard();
          registry.current.set(id, { ...state, dirty: false });
        }
      });
      setStates([...registry.current.values()]);
    }
    decision.current = null;
    setOpen(false);
    resolve(allowed);
  }, []);
  const confirmLeave = useCallback(async (scope?: string) => {
    if (decision.current) return false;
    if (
      ![...registry.current.values()].some(
        (state) =>
          (scope === undefined || state.scope === scope) &&
          (state.dirty || state.busy),
      )
    )
      return true;
    scopeRef.current = scope;
    origin.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    return await new Promise<boolean>((resolve) => {
      decision.current = resolve;
      setOpen(true);
    });
  }, []);
  useEffect(() => {
    if (!states.some((state) => state.dirty || state.busy)) return;
    const warn = (event: BeforeUnloadEvent) => {
      if (isBlocked()) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isBlocked, states]);
  useEffect(
    () => () => {
      decision.current?.(false);
      decision.current = null;
    },
    [],
  );
  const context = useMemo(
    () => ({ update, remove, isBlocked, confirmLeave }),
    [update, remove, isBlocked, confirmLeave],
  );
  const relevant = states.filter(
    (state) =>
      scopeRef.current === undefined || state.scope === scopeRef.current,
  );
  const busy = relevant.some((state) => state.busy);
  const dirty = relevant.some((state) => state.dirty);
  const custom = relevant.find((state) => state.dirty)?.leaveConfirmation;
  return (
    <LeaveGuardContext.Provider value={context}>
      {children}
      <AppConfirm
        open={open}
        onOpenChange={(next) => {
          if (!next) finish(false);
        }}
        returnFocusRef={origin}
        title={
          busy
            ? tr.overlays.leaveBusyTitle
            : dirty
              ? (custom?.title ?? tr.overlays.leaveTitle)
              : tr.overlays.leaveReadyTitle
        }
        description={
          busy
            ? tr.overlays.leaveSaving
            : dirty
              ? (custom?.description ?? tr.overlays.leaveDescription)
              : tr.overlays.leaveSaved
        }
        confirmLabel={
          dirty
            ? (custom?.confirmLabel ?? tr.overlays.leave)
            : tr.overlays.leavePlain
        }
        cancelLabel={custom?.cancelLabel ?? tr.overlays.keepEditing}
        confirmDisabled={busy}
        confirmDelaySeconds={custom?.confirmDelaySeconds}
        onConfirm={() => finish(true)}
      />
    </LeaveGuardContext.Provider>
  );
};
