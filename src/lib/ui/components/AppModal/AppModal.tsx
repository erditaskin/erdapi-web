"use client";
import { AppDialog, type AppDialogProps } from "../AppDialog/AppDialog";
export const AppModal = (props: AppDialogProps) => <AppDialog {...props} />;

export const AppFullscreenModal = (
  props: Omit<AppDialogProps, "size" | "closeOnOutside">,
) => <AppModal {...props} size="fullscreen" closeOnOutside={false} />;
