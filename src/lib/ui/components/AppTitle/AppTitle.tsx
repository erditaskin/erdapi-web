import type { HTMLAttributes } from "react";
export type AppTitleProps = HTMLAttributes<HTMLHeadingElement> & {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  size?: "page" | "section" | "card";
};
export const AppTitle = ({
  as: Element = "h1",
  size,
  className = "",
  ...props
}: AppTitleProps) => (
  <Element
    {...props}
    className={`sd-title ${className}`}
    data-size={size ?? (Element === "h1" ? "page" : "section")}
  />
);
