"use client";
import { AppOverlaySurface, type AppDialogProps } from "../AppDialog/AppDialog";
export type AppDrawerProps = AppDialogProps & { side?: "left" | "right" };
export const AppDrawer = (props: AppDrawerProps) => (
  <AppOverlaySurface {...props} variant="drawer" />
);
