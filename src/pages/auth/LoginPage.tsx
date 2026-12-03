import { ArrowRight, Eye, EyeOff, Layers3, LockKeyhole } from "lucide-react";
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
  const [visible, setVisible] = useState(false);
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
        setVisible(false);
      }
    } catch (error) {
      setError(authError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="evopanel-auth">
      <div className="evopanel-login">
        <div className="evopanel-login-brand">
          <span className="evopanel-login-symbol" aria-hidden="true">
            <Layers3 size={31} strokeWidth={1.65} />
          </span>
          <AppTitle>
            evopanel<span aria-hidden="true">.</span>
          </AppTitle>
          <AppText>{copy.workspace}</AppText>
        </div>
        <section className="evopanel-auth-card" aria-label={copy.signIn}>
          {challenge && (
            <AppTitle as="h2" size="section">
              {copy.verify}
            </AppTitle>
          )}
          {notice && !challenge && <AppText role="status">{notice}</AppText>}
          <form
            className="evopanel-login-form"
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
                  type={visible ? "text" : "password"}
                  endAdornment={
                    <button
                      className="evopanel-password-toggle"
                      type="button"
                      aria-label={
                        visible ? copy.hidePassword : copy.showPassword
                      }
                      onClick={() => setVisible(!visible)}
                    >
                      {visible ? (
                        <EyeOff size={18} aria-hidden="true" />
                      ) : (
                        <Eye size={18} aria-hidden="true" />
                      )}
                    </button>
                  }
                  maxLength={128}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </>
            )}
            {error && <AppText role="alert">{error}</AppText>}
            <AppButton
              className="evopanel-login-submit"
              type="submit"
              disabled={busy}
            >
              {busy ? copy.processing : challenge ? copy.verify : copy.signIn}
              <ArrowRight size={16} aria-hidden="true" />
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
          {!challenge && (
            <AppText className="evopanel-login-note" variant="caption">
              <LockKeyhole size={14} aria-hidden="true" /> {copy.emailStep}
            </AppText>
          )}
        </section>
      </div>
    </main>
  );
};
