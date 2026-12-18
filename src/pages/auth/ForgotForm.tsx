import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useForgotPassword } from "../../api/auth";
import { getErrorMessage } from "../../api/client";
import { safeNextPath } from "../../auth/next";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { FormAlert } from "./Feedback";
import { StageLink, useStageExit } from "./stageNav";
import { describedBy, isEmail, nextQuery } from "./validation";

/** POST /api/auth/forgot-password → Reset stage carrying the email and a notice. */
export function ForgotForm() {
  const navigate = useNavigate();
  const exit = useStageExit();
  const [params] = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const forgot = useForgotPassword();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = isEmail(email) ? null : "Enter a valid email address.";
    setFieldError(error);
    setServerError(null);
    if (error) return;

    const trimmedEmail = email.trim();
    forgot.mutate(
      { email: trimmedEmail },
      {
        onSuccess: (response) => {
          toast.success(response.message || `Code sent to ${trimmedEmail}`);
          exit(() =>
            navigate(`/reset-password${nextQuery(next)}`, {
              state: { email: trimmedEmail, notice: `Code sent to ${trimmedEmail}.` },
            }),
          );
        },
        onError: (mutationError) => setServerError(getErrorMessage(mutationError)),
      },
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <Field htmlFor="forgot-email" label="Email" error={fieldError ?? undefined}>
        <input
          id="forgot-email"
          name="email"
          type="email"
          inputMode="email"
          className="input"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={describedBy("forgot-email", undefined, fieldError ?? undefined)}
        />
      </Field>

      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      <Button type="submit" className="w-full" disabled={forgot.isPending} aria-busy={forgot.isPending || undefined}>
        {forgot.isPending ? "Sending code…" : "Send reset code"}
      </Button>

      <p className="text-center text-sm text-ink-2">
        <StageLink to={`/login${nextQuery(next)}`} className="link">
          Back to log in
        </StageLink>
      </p>
    </form>
  );
}
