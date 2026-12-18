import { useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useLogin } from "../../api/auth";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../auth/AuthContext";
import { safeNextPath } from "../../auth/next";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { FormAlert } from "./Feedback";
import { PasswordField } from "./PasswordField";
import { StageLink } from "./stageNav";
import { describedBy, nextQuery } from "./validation";

interface LoginFieldErrors {
  identifier?: string;
  pw?: string;
}

/** POST /api/auth/login → AuthResponseDto → store token + summary → next or /hub. */
export function LoginForm() {
  const { loginUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const presetEmail = (location.state as { email?: string } | null)?.email ?? "";

  const [emailOrUsername, setEmailOrUsername] = useState(presetEmail);
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const login = useLogin();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: LoginFieldErrors = {};
    if (!emailOrUsername.trim()) errors.identifier = "Enter your email or username.";
    if (!password) errors.pw = "Enter your password.";
    setFieldErrors(errors);
    setServerError(null);
    if (errors.identifier || errors.pw) return;

    login.mutate(
      { emailOrUsername: emailOrUsername.trim(), password },
      {
        onSuccess: (auth) => {
          loginUser(auth);
          toast.success("Logged in");
          navigate(next ?? "/hub", { replace: true });
        },
        onError: (error) => setServerError(getErrorMessage(error)),
      },
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <Field htmlFor="login-identifier" label="Email or username" error={fieldErrors.identifier}>
        <input
          id="login-identifier"
          name="emailOrUsername"
          type="text"
          className="input"
          value={emailOrUsername}
          onChange={(event) => setEmailOrUsername(event.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={fieldErrors.identifier ? true : undefined}
          aria-describedby={describedBy("login-identifier", undefined, fieldErrors.identifier)}
        />
      </Field>

      <PasswordField
        id="login-password"
        label="Password"
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
        error={fieldErrors.pw}
      />

      <div className="-mt-1 flex justify-end">
        <StageLink
          to={`/forgot-password${nextQuery(next)}`}
          className="link rounded-keycap text-sm"
        >
          Forgot password?
        </StageLink>
      </div>

      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      <Button type="submit" className="w-full" disabled={login.isPending} aria-busy={login.isPending || undefined}>
        {login.isPending ? "Logging in…" : "Log in"}
      </Button>

      <p className="text-center text-sm text-ink-2">
        New here?{" "}
        <StageLink to={`/register${nextQuery(next)}`} className="link">
          Create an account
        </StageLink>
      </p>
    </form>
  );
}
