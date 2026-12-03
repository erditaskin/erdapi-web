import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { adminSessionKey, auth, sessionExpired } from "../../lib/data/auth";
import { authCopy as copy } from "../../lib/i18n/auth";
import { AppButton } from "../../lib/ui/components/AppButton/AppButton";
import { AppText } from "../../lib/ui/components/AppText/AppText";
import { AdministrationPage } from "../administration/AdministrationPage";
import { LoginPage } from "./LoginPage";

export const AdminGate = () => {
  const client = useQueryClient();
  const [notice, setNotice] = useState("");
  const session = useQuery({
    queryKey: adminSessionKey,
    queryFn: ({ signal }) => auth.session(signal),
    retry: false,
  });

  useEffect(() => {
    const refresh = () =>
      void client.invalidateQueries({ queryKey: adminSessionKey });
    window.addEventListener(sessionExpired, refresh);
    return () => window.removeEventListener(sessionExpired, refresh);
  }, [client]);

  const clear = (message = "") => {
    setNotice(message);
    client.setQueryData(adminSessionKey, null);
    client.removeQueries({ queryKey: ["admin"] });
    client.removeQueries({ queryKey: ["games"] });
  };
  if (session.isPending) return <AppText role="status">{copy.loading}</AppText>;
  if (session.isError)
    return (
      <main className="evopanel-auth">
        <div className="evopanel-auth-card">
          <AppText role="alert">{copy.unavailable}</AppText>
          <AppButton onClick={() => void session.refetch()}>
            {copy.retry}
          </AppButton>
        </div>
      </main>
    );
  if (!session.data)
    return (
      <LoginPage
        notice={notice}
        onLogin={() => {
          setNotice("");
          void session.refetch();
        }}
      />
    );

  return (
    <AdministrationPage
      session={session.data}
      onLogout={() => clear()}
      onPasswordChanged={() => clear(copy.changed)}
    />
  );
};
