import { LoaderCircle, X } from "lucide-react";
import { Tabs } from "radix-ui";
import { useState, type PropsWithChildren, type ReactNode } from "react";
import { interfaceLanguage } from "../i18n/locale";
import {
  FormScopeContext,
  useAppLeaveGuard,
} from "../ui/components/AppLeaveGuard/LeaveGuardContext";
import {
  createScreenLoading,
  ScreenLoadingContext,
  ScreenLoadingScope,
  useScreenLoading,
} from "./screen-loading";
import { useScreens } from "./screen-store";

export type ScreenDefinition = { id: string; label: string };
const labels = {
  tr: {
    close: (name: string) => `${name} sekmesini kapat`,
    loading: "Sayfa yükleniyor",
    tabs: "Açık ekranlar",
  },
  en: {
    close: (name: string) => `Close ${name} tab`,
    loading: "Loading page",
    tabs: "Open screens",
  },
  de: {
    close: (name: string) => `Tab ${name} schließen`,
    loading: "Seite wird geladen",
    tabs: "Geöffnete Tabs",
  },
  ru: {
    close: (name: string) => `Закрыть вкладку «${name}»`,
    loading: "Загрузка страницы",
    tabs: "Открытые вкладки",
  },
}[interfaceLanguage];
const { close: closeLabel, loading: loadingLabel, tabs: label } = labels;

export const ScreenTabsRoot = ({ children }: PropsWithChildren) => {
  const { active, openScreen } = useScreens();
  const [loading] = useState(createScreenLoading);
  return (
    <ScreenLoadingContext.Provider value={loading}>
      <Tabs.Root
        value={active}
        onValueChange={openScreen}
        className="okr-screen-root"
      >
        {children}
      </Tabs.Root>
    </ScreenLoadingContext.Provider>
  );
};

export const ScreenTabsList = ({
  screens,
}: {
  screens: readonly ScreenDefinition[];
}) => {
  const { active, open, closeScreen } = useScreens();
  const leaveGuard = useAppLeaveGuard();
  if (!open.length) return null;

  const close = async (id: string) => {
    if (!(await leaveGuard.confirmLeave(id))) return;
    const active = closeScreen(id);
    if (active === undefined) return;
    requestAnimationFrame(() => {
      const target = active
        ? document.querySelector('[role="tab"][aria-selected="true"]')
        : document.querySelector("#workspace-content");
      if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    });
  };
  return (
    <div className="okr-screen-tab-strip">
      <Tabs.List className="okr-screen-tabs" aria-label={label} loop>
        {open.map((id) => {
          const screenLabel = screens.find(
            (candidate) => candidate.id === id,
          )?.label;
          return (
            screenLabel && (
              <div className="okr-screen-tab" key={id}>
                <Tabs.Trigger
                  className="okr-screen-tab-trigger"
                  value={id}
                  onKeyDown={(event) => {
                    if (event.key === "Delete") {
                      event.preventDefault();
                      void close(id);
                    }
                  }}
                >
                  {screenLabel}
                </Tabs.Trigger>
                <button
                  type="button"
                  className="okr-screen-tab-close"
                  aria-label={closeLabel(screenLabel)}
                  onClick={() => {
                    void close(id);
                  }}
                >
                  <X size={10} aria-hidden="true" />
                </button>
              </div>
            )
          );
        })}
      </Tabs.List>
      <TabProgress id={active} />
    </div>
  );
};

const TabProgress = ({ id }: { id: string }) => {
  const loading = useScreenLoading(id);
  return loading ? (
    <div
      className="okr-tab-progress"
      role="progressbar"
      aria-label={loadingLabel}
    />
  ) : null;
};

const ScreenPanel = ({
  id,
  active,
  children,
}: PropsWithChildren<{ id: string; active: boolean }>) => {
  const loading = useScreenLoading(id);
  return (
    <Tabs.Content
      value={id}
      forceMount
      hidden={!active}
      className="okr-screen-panel"
      aria-busy={loading || undefined}
    >
      <ScreenLoadingScope.Provider value={id}>
        <FormScopeContext.Provider value={id}>
          {children}
        </FormScopeContext.Provider>
      </ScreenLoadingScope.Provider>
      {loading && active && (
        <div className="okr-screen-loading">
          <LoaderCircle
            className="okr-screen-spinner"
            size={28}
            aria-hidden="true"
          />
        </div>
      )}
    </Tabs.Content>
  );
};

export const ScreenTabsPanels = ({
  render,
}: {
  render: (id: string) => ReactNode;
}) => {
  const { active, open } = useScreens();
  return open.map((id) => (
    <ScreenPanel key={id} id={id} active={id === active}>
      {render(id)}
    </ScreenPanel>
  ));
};
