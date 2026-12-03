"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Menu, SlidersHorizontal } from "lucide-react";
import { composition as tr } from "../../../i18n/composition";
import { AppButton } from "../AppButton/AppButton";
import { AppLink } from "../AppLink/AppLink";
import { AppHint } from "../AppHint/AppHint";
import { AppText } from "../AppText/AppText";
import { AppDrawer } from "../AppDrawer/AppDrawer";
export type AppWorkspaceShellProps = {
  brand: ReactNode;
  selection?: ReactNode;
  mobileSelectionLabel?: string;
  actions?: ReactNode;
  contentHeader?: ReactNode;
  sidebar: (compact: boolean, onSelect?: () => void) => ReactNode;
  sidebarFooter?: ReactNode;
  pinned: boolean;
  onPinnedChange: (pinned: boolean) => void;
  children: ReactNode;
  width?: "centered" | "wide";
};
const WorkspaceSidebar = ({
  render,
  onSelect,
}: {
  render: AppWorkspaceShellProps["sidebar"];
  onSelect: () => void;
}) => render(false, onSelect);

export const AppWorkspaceShell = ({
  brand,
  selection,
  mobileSelectionLabel,
  actions,
  contentHeader,
  sidebar,
  sidebarFooter,
  pinned,
  onPinnedChange,
  children,
  width = "wide",
}: AppWorkspaceShellProps) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectionOpen, setSelectionOpen] = useState(false);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 599px)");
    const resize = () => {
      setPhone(media.matches);
      if (!media.matches) setSelectionOpen(false);
    };
    resize();
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  const collapsedSelection = !!mobileSelectionLabel && phone;
  const [preview, setPreview] = useState(false);
  const workspace = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const pointerInside = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = useId();
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    // Wrapped selection controls must also move fixed sidebars and study panels.
    const observer = new ResizeObserver(() => {
      workspace.current?.style.setProperty(
        "--workspace-header-height",
        `${element.getBoundingClientRect().height}px`,
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const open = pinned || preview;
  const cancelClose = () => clearTimeout(timer.current);
  const show = () => {
    cancelClose();
    pointerInside.current = true;
    setPreview(true);
  };
  const leave = () => {
    pointerInside.current = false;
    cancelClose();
    timer.current = setTimeout(() => {
      if (!panel.current?.contains(document.activeElement)) setPreview(false);
    }, 160);
  };
  const blur = (next: EventTarget | null) => {
    if (
      !pointerInside.current &&
      !(
        next instanceof Node &&
        (panel.current?.contains(next) || trigger.current?.contains(next))
      )
    )
      setPreview(false);
  };
  useEffect(() => {
    const media = window.matchMedia("(min-width: 960px)");
    const resize = () => {
      setPreview(false);
      if (media.matches) setMobileOpen(false);
    };
    media.addEventListener("change", resize);
    return () => {
      clearTimeout(timer.current);
      media.removeEventListener("change", resize);
    };
  }, []);
  const closePreview = () => {
    cancelClose();
    setPreview(false);
    if (!pinned)
      requestAnimationFrame(() =>
        document
          .getElementById("workspace-content")
          ?.focus({ preventScroll: true }),
      );
  };
  return (
    <div
      ref={workspace}
      className="sd-workspace"
      data-pinned={pinned}
      data-menu-open={open}
      data-mobile-selection={!!mobileSelectionLabel}
    >
      <AppLink
        className="sd-skip-link"
        href="#workspace-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("workspace-content")?.focus();
        }}
      >
        {tr.layout.skip}
      </AppLink>
      <header ref={header} className="sd-workspace-header">
        <div className="sd-workspace-brand">{brand}</div>
        <AppHint
          asChild
          showClose={false}
          label={pinned ? tr.layout.unpin : tr.layout.pin}
          content={
            <div className="sd-menu-pin-hint">
              <AppText tone="default">
                {pinned ? tr.layout.unpinHint : tr.layout.pinHint}
              </AppText>
            </div>
          }
        >
          <AppButton
            ref={trigger}
            className="sd-workspace-desktop-toggle"
            variant="ghost"
            aria-label={pinned ? tr.layout.unpin : tr.layout.pin}
            aria-pressed={pinned}
            aria-expanded={open}
            aria-controls={id}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") show();
            }}
            onPointerLeave={leave}
            onFocus={() => setPreview(true)}
            onBlur={(event) => blur(event.relatedTarget)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                cancelClose();
                setPreview(true);
                requestAnimationFrame(() =>
                  panel.current
                    ?.querySelector<HTMLAnchorElement>("a[href]")
                    ?.focus(),
                );
              }
              if (event.key === "Escape") {
                cancelClose();
                setPreview(false);
              }
            }}
            onClick={() => {
              cancelClose();
              setPreview(false);
              onPinnedChange(!pinned);
            }}
          >
            <Menu size={20} aria-hidden="true" />
          </AppButton>
        </AppHint>
        <AppButton
          className="sd-workspace-mobile-toggle"
          variant="ghost"
          aria-label={tr.layout.openMenu}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        >
          <Menu size={20} aria-hidden="true" />
        </AppButton>
        {selection && !collapsedSelection && (
          <div className="sd-workspace-selection">{selection}</div>
        )}
        <div
          className="sd-workspace-actions"
          aria-label={tr.layout.headerActions}
        >
          {collapsedSelection && (
            <AppButton
              variant="ghost"
              size="compact"
              className="sd-workspace-selection-trigger"
              aria-label={mobileSelectionLabel}
              aria-haspopup="dialog"
              aria-expanded={selectionOpen}
              onClick={() => setSelectionOpen(true)}
            >
              <SlidersHorizontal size={20} aria-hidden="true" />
            </AppButton>
          )}
          {actions}
        </div>
      </header>
      <aside
        ref={panel}
        id={id}
        className="sd-workspace-sidebar"
        inert={!open || undefined}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") show();
        }}
        onPointerLeave={leave}
        onBlur={(event) => blur(event.relatedTarget)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !pinned) {
            event.preventDefault();
            trigger.current?.focus();
            setPreview(false);
          }
        }}
      >
        <div className="sd-workspace-nav-scroll">
          <WorkspaceSidebar render={sidebar} onSelect={closePreview} />
        </div>
        {sidebarFooter && (
          <div className="sd-workspace-sidebar-footer">{sidebarFooter}</div>
        )}
      </aside>
      <main
        className="sd-workspace-content"
        data-width={width}
        data-content-header={!!contentHeader || undefined}
        id="workspace-content"
        tabIndex={-1}
      >
        {contentHeader ? (
          <>
            <div className="okr-content-header">{contentHeader}</div>
            <div className="okr-content-body">{children}</div>
          </>
        ) : (
          children
        )}
      </main>
      {collapsedSelection && (
        <AppDrawer
          open={selectionOpen}
          onOpenChange={setSelectionOpen}
          title={mobileSelectionLabel}
          side="right"
          size="small"
        >
          {selection}
        </AppDrawer>
      )}
      <AppDrawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        title={tr.layout.navigation}
        side="left"
        size="small"
        footer={sidebarFooter}
      >
        {sidebar(false, () => setMobileOpen(false))}
      </AppDrawer>
    </div>
  );
};
