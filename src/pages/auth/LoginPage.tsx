import { useState, type FormEvent } from "react";
import { auth } from "../../lib/data/auth";
import { authCopy as copy, authError } from "../../lib/i18n/auth";
import { AppButton } from "../../lib/ui/components/AppButton/AppButton";
import { AppInput } from "../../lib/ui/components/AppInput/AppInput";
import { AppText } from "../../lib/ui/components/AppText/AppText";
import { AppTitle } from "../../lib/ui/components/AppTitle/AppTitle";

export const LoginPage = ({
  onLogin,
  notice,
}: {
  onLogin: () => void;
  notice: string;
}) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (challenge) {
        await auth.verify(challenge, code);
        onLogin();
      } else {
        const result = await auth.login(username, password);
        setChallenge(result.challenge);
        setPassword("");
      }
    } catch (error) {
      setError(authError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="evopanel-auth">
      <section className="evopanel-auth-card">
        <AppText className="evopanel-brand">evopanel</AppText>
        <AppTitle>{challenge ? copy.verify : copy.title}</AppTitle>
        {notice && !challenge && <AppText role="status">{notice}</AppText>}
        <form
          className="okr-form-stack"
          onSubmit={(event) => void submit(event)}
        >
          {challenge ? (
            <AppInput
              key={challenge}
              label={copy.code}
              hint={copy.codeHint}
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={4}
              pattern="[0-9]{4}"
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          ) : (
            <>
              <AppInput
                label={copy.username}
                autoComplete="username"
                maxLength={64}
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
              <AppInput
                label={copy.password}
                autoComplete="current-password"
                type="password"
                maxLength={128}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </>
          )}
          {error && <AppText role="alert">{error}</AppText>}
          <AppButton type="submit" disabled={busy}>
            {challenge ? copy.verify : copy.signIn}
          </AppButton>
          {challenge && (
            <AppButton
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setChallenge("");
                setCode("");
                setError("");
              }}
            >
              {copy.restart}
            </AppButton>
          )}
        </form>
      </section>
    </main>
  );
};
