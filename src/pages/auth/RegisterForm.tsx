import { useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useRegister } from "../../api/auth";
import { getErrorMessage } from "../../api/client";
import { safeNextPath } from "../../auth/next";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { FormAlert } from "./Feedback";
import { PasswordField } from "./PasswordField";
import { StageLink, useStageExit } from "./stageNav";
import { describedBy, isEmail, nextQuery } from "./validation";

type Role = "Boarder" | "MessManager";

const ROLE_OPTIONS: { value: Role; title: string; helper: string }[] = [
  { value: "Boarder", title: "Member", helper: "I was invited to a mess" },
  { value: "MessManager", title: "Mess manager", helper: "I am setting up a new mess" },
];

interface RegisterFieldErrors {
  fullName?: string;
  username?: string;
  email?: string;
  pw?: string;
}

/** POST /api/auth/register → OTP stage with the submitted email. */
export function RegisterForm() {
  const navigate = useNavigate();
  const exit = useStageExit();
  const location = useLocation();
  const [params] = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const presetEmail = (location.state as { email?: string } | null)?.email ?? "";

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState(presetEmail);
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("Boarder");
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const register = useRegister();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: RegisterFieldErrors = {};
    if (!fullName.trim()) errors.fullName = "Enter your full name.";
    if (username.trim().length < 3) errors.username = "Username must be at least 3 characters.";
    if (!isEmail(email)) errors.email = "Enter a valid email address.";
    if (password.length < 6) errors.pw = "Password must be at least 6 characters.";
    setFieldErrors(errors);
    setServerError(null);
    if (Object.keys(errors).length > 0) return;

    const trimmedEmail = email.trim();
    register.mutate(
      { fullName: fullName.trim(), username: username.trim(), email: trimmedEmail, password, role },
      {
        onSuccess: (response) => {
          toast.success(response.message || "Account created. Check your email for the code.");
          exit(() =>
            navigate(`/verify-otp${nextQuery(next)}`, {
              state: { email: trimmedEmail, mode: "register" },
            }),
          );
        },
        onError: (error) => setServerError(getErrorMessage(error)),
      },
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <Field htmlFor="register-full-name" label="Full name" error={fieldErrors.fullName}>
        <input
          id="register-full-name"
          name="fullName"
          type="text"
          className="input"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          autoComplete="name"
          aria-invalid={fieldErrors.fullName ? true : undefined}
          aria-describedby={describedBy("register-full-name", undefined, fieldErrors.fullName)}
        />
      </Field>

      <Field
        htmlFor="register-username"
        label="Username"
        hint="Friends will find you by username"
        error={fieldErrors.username}
      >
        <input
          id="register-username"
          name="username"
          type="text"
          className="input"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={fieldErrors.username ? true : undefined}
          aria-describedby={describedBy("register-username", "Friends will find you by username", fieldErrors.username)}
        />
      </Field>

      <Field htmlFor="register-email" label="Email" error={fieldErrors.email}>
        <input
          id="register-email"
          name="email"
          type="email"
          inputMode="email"
          className="input"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={describedBy("register-email", undefined, fieldErrors.email)}
        />
      </Field>

      <PasswordField
        id="register-password"
        label="Password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        hint="At least 6 characters"
        error={fieldErrors.pw}
      />

      <fieldset className="flex flex-col">
        <legend className="mb-2 text-sm font-medium text-ink-2">Role</legend>
        <div className="flex flex-col gap-2">
          {ROLE_OPTIONS.map((option) => {
            const checked = role === option.value;
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-start gap-3 rounded-control border p-3 transition-colors duration-150 ease-soft has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                  checked
                    ? "border-accent bg-accent-soft"
                    : "border-line-strong bg-surface hover:bg-surface-raised"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={checked}
                  onChange={() => setRole(option.value)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-ink">{option.title}</span>
                  <span className="text-xs text-ink-2">{option.helper}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      <Button
        type="submit"
        className="w-full"
        disabled={register.isPending}
        aria-busy={register.isPending || undefined}
      >
        {register.isPending ? "Creating account…" : "Create account"}
      </Button>

      <p className="text-center text-sm text-ink-2">
        Already have an account?{" "}
        <StageLink to={`/login${nextQuery(next)}`} className="link">
          Log in
        </StageLink>
      </p>
    </form>
  );
}
