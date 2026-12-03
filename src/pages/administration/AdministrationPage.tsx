import { useQuery } from "@tanstack/react-query";
import {
  Database,
  LayoutGrid,
  KeyRound,
  LogOut,
  UserRound,
  Users,
} from "lucide-react";
import { useState } from "react";
import { admin, type HubApp, type Resource } from "../../lib/data/admin";
import { copy } from "../../lib/i18n/admin";
import { auth, type AdminSession } from "../../lib/data/auth";
import { authCopy, authError } from "../../lib/i18n/auth";
import {
  ScreenStoreProvider,
  useScreens,
} from "../../lib/screens/screen-store";
import {
  ScreenTabsList,
  ScreenTabsPanels,
  ScreenTabsRoot,
} from "../../lib/screens/ScreenTabs";
import { AppButton } from "../../lib/ui/components/AppButton/AppButton";
import { AppMenu } from "../../lib/ui/components/AppMenu/AppMenu";
import { AppLink } from "../../lib/ui/components/AppLink/AppLink";
import { AppPage } from "../../lib/ui/components/AppPage/AppPage";
import { AppSelect } from "../../lib/ui/components/AppSelect/AppSelect";
import { AppSidebar } from "../../lib/ui/components/AppSidebar/AppSidebar";
import { AppText } from "../../lib/ui/components/AppText/AppText";
import { AppWorkspaceShell } from "../../lib/ui/components/AppWorkspaceShell/AppWorkspaceShell";
import { PasswordPage } from "../auth/PasswordPage";
import { AppsPanel } from "./AppsPanel";
import { RecordsPanel } from "./RecordsPanel";

const icons = { users: Users, sessions: KeyRound, saves: Database };
const screenId = (appId: string, resource: Resource) => `${resource}@${appId}`;
const appScreens = (app: HubApp) =>
  app.resources.map((resource) => ({
    id: screenId(app.id, resource),
    label: copy[resource],
    resource,
    app,
  }));
type AccountProps = {
  session: AdminSession;
  onLogout: () => void;
  onPasswordChanged: () => void;
};

const Workspace = ({
  app,
  apps,
  selectApp,
  session,
  onLogout,
  onPasswordChanged,
}: AccountProps & {
  app: HubApp;
  apps: HubApp[];
  selectApp: (id: string) => void;
}) => {
  const [pinned, setPinned] = useState(true);
  const [logoutError, setLogoutError] = useState("");
  const logout = async () => {
    try {
      await auth.logout();
      onLogout();
    } catch (error) {
      setLogoutError(authError(error));
    }
  };
  const { active, openScreen, closeScreen } = useScreens();
  const screens = apps.flatMap(appScreens);
  const tabs = [
    ...screens.map(({ id, label, app }) => ({
      id,
      label: `${label} @${app.id}`,
    })),
    { id: "password", label: authCopy.change },
    { id: "apps", label: copy.apps },
  ];
  return (
    <ScreenTabsRoot>
      <AppWorkspaceShell
        brand={
          <AppLink href="/" className="evopanel-brand">
            evopanel
          </AppLink>
        }
        pinned={pinned}
        onPinnedChange={setPinned}
        mobileSelectionLabel={app.label}
        selection={
          <AppSelect
            label={copy.app}
            placeholder={copy.app}
            value={app.id}
            onValueChange={selectApp}
            options={apps.map((option) => ({
              value: option.id,
              label: option.label,
            }))}
          />
        }
        actions={
          <AppMenu
            label={authCopy.profile}
            header={<AppText>{session.email}</AppText>}
            trigger={
              <AppButton variant="ghost" aria-label={authCopy.profile}>
                <UserRound size={16} />
                {session.username}
              </AppButton>
            }
            items={[
              {
                id: "password",
                label: authCopy.change,
                icon: <KeyRound size={16} />,
                onSelect: () => openScreen("password"),
              },
              {
                id: "logout",
                label: authCopy.logOut,
                icon: <LogOut size={16} />,
                onSelect: () => void logout(),
              },
            ]}
          />
        }
        contentHeader={<ScreenTabsList screens={tabs} />}
        sidebar={(compact, onSelect) => (
          <div className="okr-tree-menu">
            <AppSidebar
              label={copy.apps}
              compact={compact}
              onSelect={onSelect}
              groups={[
                {
                  id: "hub-settings",
                  label: copy.apps,
                  variant: "standalone",
                  items: [
                    {
                      id: "apps",
                      label: copy.apps,
                      href: "#apps",
                      active: active === "apps",
                      icon: <LayoutGrid size={16} />,
                    },
                  ],
                },
                {
                  id: `app-${app.id}`,
                  label: app.label,
                  variant: "accordion",
                  icon: <LayoutGrid size={16} />,
                  items: appScreens(app).map(({ id, label, resource }) => {
                    const Icon = icons[resource];
                    return {
                      id,
                      label,
                      href: `#${id}`,
                      active: id === active,
                      icon: <Icon size={16} />,
                    };
                  }),
                },
              ]}
              renderLink={({ onClick, ...link }) => (
                <AppLink
                  {...link}
                  onClick={(event) => {
                    event.preventDefault();
                    if (link.href) openScreen(link.href.slice(1));
                    onClick?.(event);
                  }}
                />
              )}
            />
          </div>
        )}
      >
        {logoutError && <AppText role="alert">{logoutError}</AppText>}
        <ScreenTabsPanels
          render={(id) => {
            if (id === "apps")
              return (
                <AppPage title={copy.apps} section="evopanel">
                  <AppsPanel
                    apps={apps}
                    onSaved={({ id: appId, resources }) => {
                      const previous = apps.find((item) => item.id === appId);
                      for (const resource of previous?.resources ?? []) {
                        if (!resources.includes(resource))
                          closeScreen(screenId(appId, resource));
                      }
                    }}
                  />
                </AppPage>
              );
            if (id === "password")
              return (
                <AppPage title={authCopy.change} section={authCopy.profile}>
                  <PasswordPage onChanged={onPasswordChanged} />
                </AppPage>
              );
            const screen = screens.find((candidate) => candidate.id === id);
            return screen ? (
              <AppPage title={screen.label} section={screen.app.label}>
                {screen.app.connected ? (
                  <RecordsPanel
                    appId={screen.app.id}
                    resource={screen.resource}
                  />
                ) : (
                  <AppText>
                    Bu uygulamanın veri kaynağı henüz bağlı değil.
                  </AppText>
                )}
              </AppPage>
            ) : null;
          }}
        />
      </AppWorkspaceShell>
    </ScreenTabsRoot>
  );
};

export const AdministrationPage = (account: AccountProps) => {
  const [selected, selectApp] = useState("masterland");
  const apps = useQuery({
    queryKey: ["apps"],
    queryFn: ({ signal }) => admin.apps(signal),
  });
  if (apps.isPending) return <AppText role="status">{copy.loading}</AppText>;
  if (apps.isError || !apps.data.length)
    return (
      <main>
        <AppText role="alert">{copy.error}</AppText>
        <AppButton onClick={() => void apps.refetch()}>{copy.retry}</AppButton>
      </main>
    );
  const app = apps.data.find(({ id }) => id === selected) ?? apps.data[0];
  return (
    <ScreenStoreProvider
      initialScreen={
        app.resources.length ? screenId(app.id, app.resources[0]) : "apps"
      }
    >
      <Workspace
        app={app}
        apps={apps.data}
        selectApp={selectApp}
        {...account}
      />
    </ScreenStoreProvider>
  );
};
