import type { HTMLAttributes } from "react";
export type AppTextProps = HTMLAttributes<HTMLElement> & {
  as?:
    | "p"
    | "div"
    | "dt"
    | "dd"
    | "span"
    | "strong"
    | "time"
    | "h1"
    | "h2"
    | "h3"
    | "h4"
    | "h5"
    | "h6";
  dateTime?: string;
  variant?: "body" | "intro" | "caption" | "eyebrow" | "badge";
  tone?: "default" | "muted";
};
export const AppText = ({
  as: Element = "p",
  variant = "body",
  tone = "muted",
  className = "",
  ...props
}: AppTextProps) => (
  <Element
    {...props}
    className={`sd-text ${className}`}
    data-variant={variant}
    data-tone={tone}
  />
);
