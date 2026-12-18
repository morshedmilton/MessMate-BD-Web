import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useResendOtp, useVerifyOtp } from "../../api/auth";
import { getErrorMessage } from "../../api/client";
import { Button } from "../../components/Button";
import { CodeField } from "./CodeField";
import { FormAlert } from "./Feedback";
import { StageLink, useStageExit } from "./stageNav";
import { isSixDigitCode, nextQuery } from "./validation";

const RESEND_SECONDS = 30;

interface VerifyOtpFormProps {
  email: string;
  next: string | null;
}

/**
 * POST /api/auth/verify-otp → Login stage with the verified notice.
 * Resend: POST /api/auth/resend-otp, enabled after a 30 s mono countdown.
 */
export function VerifyOtpForm({ email, next }: VerifyOtpFormProps) {
  const navigate = useNavigate();
  const exit = useStageExit();
  const [otpCode, setOtpCode] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const verify = useVerifyOtp();
  const resend = useResendOtp();

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(id);
  }, [secondsLeft]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = isSixDigitCode(otpCode) ? null : "Enter the 6-digit code.";
    setFieldError(error);
    setServerError(null);
    if (error) return;

    verify.mutate(
      { email, otpCode },
      {
        onSuccess: (response) => {
          toast.success(response.message || "Email verified");
          exit(() =>
            navigate(`/login${nextQuery(next)}`, {
              state: { notice: "Email verified. Log in to continue.", email },
            }),
          );
        },
        onError: (mutationError) => setServerError(getErrorMessage(mutationError)),
      },
    );
  };

  const onResend = () => {
    if (secondsLeft > 0 || resend.isPending) return;
    setServerError(null);
    resend.mutate(
      { email },
      {
        onSuccess: (response) => {
          toast.success(response.message || "A new code was sent");
          setSecondsLeft(RESEND_SECONDS);
        },
        onError: (mutationError) => setServerError(getErrorMessage(mutationError)),
      },
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <CodeField id="otp-code" label="6-digit code" value={otpCode} onChange={setOtpCode} error={fieldError ?? undefined} />

      {serverError ? <FormAlert>{serverError}</FormAlert> : null}

      <Button type="submit" className="w-full" disabled={verify.isPending} aria-busy={verify.isPending || undefined}>
        {verify.isPending ? "Verifying…" : "Verify email"}
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <StageLink
          to={`/register${nextQuery(next)}`}
          state={{ email }}
          className="link rounded-keycap text-sm"
        >
          Use a different email
        </StageLink>
        <div className="flex items-center gap-2">
          {secondsLeft > 0 ? (
            <span className="font-mono text-xs tabular-nums text-ink-muted">
              Resend in 0:{String(secondsLeft).padStart(2, "0")}
            </span>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={secondsLeft > 0 || resend.isPending}
            aria-busy={resend.isPending || undefined}
            onClick={onResend}
          >
            {resend.isPending ? "Sending…" : "Resend code"}
          </button>
        </div>
      </div>
    </form>
  );
}
