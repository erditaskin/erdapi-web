"use client";
import { DropdownMenu } from "radix-ui";
import { Fragment, type ReactElement, type ReactNode } from "react";
import { useOverlayPopupStyle } from "../AppOverlay/OverlayContext";
import { AppText } from "../AppText/AppText";
/** A count shown after the label; `label` is what screen readers hear instead of the bare number. */
export type AppMenuBadge = { count: number; label: string };
export type AppMenuItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: AppMenuBadge;
  disabled?: boolean;
  separatorBefore?: boolean;
  onSelect: () => void;
};
export const AppMenu = ({
  trigger,
  label,
  items,
  header,
  footer,
  footerBeforeId,
}: {
  trigger: ReactElement;
  label: string;
  items: readonly AppMenuItem[];
  header?: ReactNode;
  footer?: ReactNode;
  footerBeforeId?: string;
}) => {
  const style = useOverlayPopupStyle();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={`sd-menu ${header ? "sd-account-menu" : ""}`}
          aria-label={label}
          sideOffset={8}
          align="end"
          collisionPadding={12}
          style={style}
        >
          <DropdownMenu.Label className="sd-menu-label">
            {header ?? label}
          </DropdownMenu.Label>
          {items.map((item) => (
            <Fragment key={item.id}>
              {item.id === footerBeforeId ? footer : null}
              <DropdownMenu.Item
                key={item.id}
                className={`sd-menu-item ${item.separatorBefore ? "sd-menu-separated" : ""}`}
                disabled={item.disabled}
                onSelect={item.onSelect}
              >
                {item.icon}
                {item.label}
                {item.badge && item.badge.count > 0 ? (
                  <>
                    <AppText
                      as="span"
                      variant="badge"
                      className="sd-menu-count"
                      aria-hidden="true"
                    >
                      {item.badge.count > 99 ? "99+" : item.badge.count}
                    </AppText>
                    <span className="sd-sr-only">{`, ${item.badge.label}`}</span>
                  </>
                ) : null}
              </DropdownMenu.Item>
            </Fragment>
          ))}
          {!footerBeforeId ? footer : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};
