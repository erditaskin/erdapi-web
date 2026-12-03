"use client";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { AppLink, type AppLinkProps } from "../AppLink/AppLink";
import { AppText } from "../AppText/AppText";
export type AppSidebarIconTone =
  | "red"
  | "blue"
  | "green"
  | "purple"
  | "yellow"
  | "favorite"
  | "repeat"
  | "important"
  | "note";
export type AppSidebarItem = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  iconTone?: AppSidebarIconTone;
  active?: boolean;
  /** A count after the label (on the icon when compact); `label` is read instead of the bare number. */
  badge?: { count: number; label: string };
};
export type AppSidebarGroup = {
  id: string;
  label: string;
  items: readonly AppSidebarItem[];
  icon?: ReactNode;
  iconTone?: AppSidebarIconTone;
  variant?: "section" | "accordion" | "standalone";
};
export type AppSidebarProps = {
  groups: readonly AppSidebarGroup[];
  label: string;
  compact?: boolean;
  onSelect?: () => void;
  renderLink?: (props: AppLinkProps) => ReactNode;
};
const SidebarGroup = ({
  group,
  compact,
  onSelect,
  renderLink,
}: {
  group: AppSidebarGroup;
  compact: boolean;
  onSelect: AppSidebarProps["onSelect"];
  renderLink: NonNullable<AppSidebarProps["renderLink"]>;
}) => {
  const active = group.items.find((item) => item.active)?.id;
  const [open, setOpen] = useState(Boolean(active));
  const [previousActive, setPreviousActive] = useState(active);
  if (previousActive !== active) {
    setPreviousActive(active);
    if (active) setOpen(true);
  }
  const items = (
    <ul className="sd-sidebar-items">
      {group.items.map((item) => {
        const badge =
          item.badge && item.badge.count > 0 ? item.badge : undefined;
        return (
          <li key={item.id}>
            {renderLink({
              href: item.href,
              className: `sd-sidebar-link${item.iconTone ? " sd-sidebar-link-toned" : ""}`,
              "aria-current": item.active ? "page" : undefined,
              "aria-label": compact
                ? badge
                  ? `${item.label}, ${badge.label}`
                  : item.label
                : undefined,
              title: compact ? item.label : undefined,
              onClick: () => onSelect?.(),
              children: (
                <>
                  <span
                    className="sd-sidebar-icon"
                    data-tone={item.iconTone}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className={compact ? "sd-sr-only" : "sd-sidebar-label"}>
                    {item.label}
                  </span>
                  {badge ? (
                    <>
                      <AppText
                        as="span"
                        variant="badge"
                        className="sd-sidebar-count"
                        aria-hidden="true"
                      >
                        {badge.count > 99 ? "99+" : badge.count}
                      </AppText>
                      {compact ? null : (
                        <span className="sd-sr-only">{`, ${badge.label}`}</span>
                      )}
                    </>
                  ) : null}
                </>
              ),
            })}
          </li>
        );
      })}
    </ul>
  );
  if (group.variant === "accordion")
    return (
      <details
        className="sd-sidebar-group sd-sidebar-accordion"
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary
          className={`sd-sidebar-group-trigger${group.iconTone ? " sd-sidebar-link-toned" : ""}`}
          title={compact ? group.label : undefined}
        >
          <span
            className="sd-sidebar-icon"
            data-tone={group.iconTone}
            aria-hidden="true"
          >
            {group.icon}
          </span>
          <span className={compact ? "sd-sr-only" : "sd-sidebar-label"}>
            {group.label}
          </span>
          <ChevronDown
            className="sd-sidebar-group-chevron"
            size={16}
            aria-hidden="true"
          />
        </summary>
        {items}
      </details>
    );
  return (
    <section className="sd-sidebar-group">
      {group.variant !== "standalone" ? (
        <h2 className={compact ? "sd-sr-only" : "sd-sidebar-group-title"}>
          {group.label}
        </h2>
      ) : null}
      {items}
    </section>
  );
};
export const AppSidebar = ({
  groups,
  label,
  compact = false,
  onSelect,
  renderLink = (props) => <AppLink {...props} />,
}: AppSidebarProps) => (
  <nav
    className="sd-sidebar-nav"
    aria-label={label}
    data-compact={compact}
    data-learner={groups.some((group) => group.id === "learning") || undefined}
    data-grouped={
      groups.some((group) => group.variant === "accordion") || undefined
    }
  >
    {groups.map((group) => (
      <SidebarGroup
        key={group.id}
        group={group}
        compact={compact}
        onSelect={onSelect}
        renderLink={renderLink}
      />
    ))}
  </nav>
);
