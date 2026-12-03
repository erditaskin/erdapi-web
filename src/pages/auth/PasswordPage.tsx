import { useState, type FormEvent } from "react";
import { auth } from "../../lib/data/auth";
import { authCopy as copy, authError } from "../../lib/i18n/auth";
import { AppButton } from "../../lib/ui/components/AppButton/AppButton";
import { AppInput } from "../../lib/ui/components/AppInput/AppInput";
import { AppText } from "../../lib/ui/components/AppText/AppText";

export const PasswordPage = ({ onChanged }: { onChanged: () => void }) => {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (next !== confirmation) {
      setError(copy.mismatch);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await auth.changePassword(current, next);
      onChanged();
    } catch (error) {
      setError(authError(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="okr-form-stack evopanel-password-form"
      onSubmit={(event) => void submit(event)}
    >
      <AppInput
        label={copy.current}
        autoComplete="current-password"
        type="password"
        required
        maxLength={128}
        value={current}
        onChange={(event) => setCurrent(event.target.value)}
      />
      <AppInput
        label={copy.next}
        autoComplete="new-password"
        type="password"
        required
        minLength={12}
        maxLength={128}
        hint={copy.minimum}
        value={next}
        onChange={(event) => setNext(event.target.value)}
      />
      <AppInput
        label={copy.confirm}
        autoComplete="new-password"
        type="password"
        required
        minLength={12}
        maxLength={128}
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
      />
      {error && <AppText role="alert">{error}</AppText>}
      <div>
        <AppButton type="submit" disabled={busy}>
          {copy.change}
        </AppButton>
      </div>
    </form>
  );
};
