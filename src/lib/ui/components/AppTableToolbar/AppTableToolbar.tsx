import type { HTMLAttributes } from "react";
export const AppTableToolbar = ({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div {...props} className={`sd-table-toolbar ${className}`} />
);
