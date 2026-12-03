"use client";
import { createContext, useContext } from "react";
import type { OverlayFormState } from "../AppOverlay/OverlayContext";
export type LeaveGuard = {
  update: (id: string, state: OverlayFormState & { scope?: string }) => void;
  remove: (id: string) => void;
  isBlocked: () => boolean;
  confirmLeave: (scope?: string) => Promise<boolean>;
};
export const FormScopeContext = createContext<string | undefined>(undefined);
export const LeaveGuardContext = createContext<LeaveGuard | null>(null);
export const useAppLeaveGuard = () => {
  const context = useContext(LeaveGuardContext);
  if (!context) throw new Error("AppLeaveGuardProvider missing");
  return context;
};
