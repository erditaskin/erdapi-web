import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";

type ScreenState = { active: string; open: readonly string[] };

const createScreenStore = (initialScreen: string) => {
  let state: ScreenState = { active: initialScreen, open: [initialScreen] };
  const listeners = new Set<() => void>();

  const publish = (next: ScreenState) => {
    state = next;
    listeners.forEach((notify) => notify());
  };

  return {
    read: () => state,
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    openScreen: (screen: string) => {
      if (state.active === screen) return;
      publish({
        active: screen,
        open: state.open.includes(screen)
          ? state.open
          : [...state.open, screen],
      });
    },
    closeScreen: (screen: string) => {
      const index = state.open.indexOf(screen);
      if (index < 0) return;
      const open = state.open.filter((id) => id !== screen);
      const active =
        state.active === screen
          ? (open[index] ?? open[index - 1] ?? "")
          : state.active;
      publish({ active, open });
      return active;
    },
  };
};

const ScreenStore = createContext<ReturnType<typeof createScreenStore> | null>(
  null,
);

export const ScreenStoreProvider = ({
  initialScreen,
  children,
}: PropsWithChildren<{ initialScreen: string }>) => {
  const [store] = useState(() => createScreenStore(initialScreen));
  return <ScreenStore.Provider value={store}>{children}</ScreenStore.Provider>;
};

export const useScreens = () => {
  const store = useContext(ScreenStore);
  if (!store) throw new Error("Screen store provider missing");
  const state = useSyncExternalStore(store.subscribe, store.read);
  return {
    ...state,
    openScreen: store.openScreen,
    closeScreen: store.closeScreen,
  };
};
