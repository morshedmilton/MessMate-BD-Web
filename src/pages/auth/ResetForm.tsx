import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useResetPassword } from "../../api/auth";
import { getErrorMessage } from "../../api/client";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { CodeField } from "./CodeField";
import { FormAlert } from "./Feedback";
import { PasswordField } from "./PasswordField";
import { StageLink, useStageExit } from "./stageNav";
import { isSixDigitCode, nextQuery } from "./validation";

interface ResetFieldErrors {
  code?: string;
  pw?: string;
}

interface ResetFormProps {
  email: string;
  next: string | null;
}

/** POST /api/auth/reset-password → Login stage with the updated notice. */
export function ResetForm({ email, next }: ResetFormProps) {
  const navigate = useNavigate();
  const exit = useStageExit();
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ResetFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const reset = useResetPassword();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: ResetFieldErrors = {};
    if (!isSixDigitCode(otpCode)) errors.code = "Enter the 6-digit code.";
    if (newPassword.length < 6) errors.pw = "Password must be at least 6 characters.";
    setFieldErrors(errors);
    setServerError(null);
    if (errors.code || errors.pw) return;

    reset.mutate(
      { email, otpCode, newPassword },
      {
        onSuccess: (response) => {
          toast.success(response.message || "Password updated");
          exit(() =>
            navigate(`/login${nextQuery(next)}`, {
              state: { notice: "Password updated. Log in with your new password.", email },
            }),
          );
        },
        onError: (mutationError) => setServerError(getErrorMessage(mutationError)),
      },
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <Field htmlFor="reset-email" label="Email">
        <input
          id="reset-email"
          name="email"
          type="email"
          className="input bg-surface-sunken text-ink-2"
          value={email}
          readOnly
          autoComplete="email"
        />
      </Field>

      <CodeField id="reset-code" label="Reset code" value={otpCode} onChange={setOtpCode} error={fieldErrors.code} />

      <PasswordField
        id="reset-password"
        label="New password"
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        hint="At least 6 characters"
        error={fieldErrors.pw}
      />

      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      <Button type="submit" className="w-full" disabled={reset.isPending} aria-busy={reset.isPending || undefined}>
        {reset.isPending ? "Updating password…" : "Update password"}
      </Button>

      <p className="text-center text-sm text-ink-2">
        <StageLink to={`/login${nextQuery(next)}`} className="link">
          Back to log in
        </StageLink>
      </p>
    </form>
  );
}
