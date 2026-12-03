import { useQuery } from "@tanstack/react-query";
import {
  Database,
  Gamepad2,
  KeyRound,
  LogOut,
  UserRound,
  Users,
} from "lucide-react";
import { useState } from "react";
import { admin, resources, type Game } from "../../lib/data/admin";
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
import { RecordsPanel } from "./RecordsPanel";

const icons = { users: Users, sessions: KeyRound, saves: Database };
const screens = resources.map((id) => ({ id, label: copy[id] }));
const tabs = [...screens, { id: "password", label: authCopy.change }];
type AccountProps = {
  session: AdminSession;
  onLogout: () => void;
  onPasswordChanged: () => void;
};

const Workspace = ({
  game,
  games,
  selectGame,
  session,
  onLogout,
  onPasswordChanged,
}: AccountProps & {
  game: Game;
  games: Game[];
  selectGame: (id: string) => void;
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
  const { active, openScreen } = useScreens();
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
        mobileSelectionLabel={game.label}
        selection={
          <AppSelect
            label={copy.game}
            placeholder={copy.game}
            value={game.id}
            onValueChange={selectGame}
            options={games.map((option) => ({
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
              label={copy.games}
              compact={compact}
              onSelect={onSelect}
              groups={[
                {
                  id: "game",
                  label: game.label,
                  variant: "accordion",
                  icon: <Gamepad2 size={16} />,
                  items: screens.map(({ id, label }) => {
                    const Icon = icons[id];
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
            if (id === "password")
              return (
                <AppPage title={authCopy.change} section={authCopy.profile}>
                  <PasswordPage onChanged={onPasswordChanged} />
                </AppPage>
              );
            const screen = screens.find((candidate) => candidate.id === id);
            return screen ? (
              <AppPage title={screen.label} section={game.label}>
                <RecordsPanel game={game.id} resource={screen.id} />
              </AppPage>
            ) : null;
          }}
        />
      </AppWorkspaceShell>
    </ScreenTabsRoot>
  );
};

export const AdministrationPage = (account: AccountProps) => {
  const [selected, selectGame] = useState("masterland");
  const games = useQuery({
    queryKey: ["games"],
    queryFn: ({ signal }) => admin.games(signal),
  });
  if (games.isPending) return <AppText role="status">{copy.loading}</AppText>;
  if (games.isError || !games.data.length)
    return (
      <main>
        <AppText role="alert">{copy.error}</AppText>
        <AppButton onClick={() => void games.refetch()}>{copy.retry}</AppButton>
      </main>
    );
  const game = games.data.find(({ id }) => id === selected) ?? games.data[0];
  return (
    <ScreenStoreProvider key={game.id} initialScreen="users">
      <Workspace
        game={game}
        games={games.data}
        selectGame={selectGame}
        {...account}
      />
    </ScreenStoreProvider>
  );
};
