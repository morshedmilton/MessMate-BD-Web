import { useCallback, useEffect, useRef } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { animate } from "animejs";
import { AuthBackdrop } from "../../components/AuthBackdrop";
import { LiquidSeal, type SealStage } from "../../components/liquid/LiquidSeal";
import { SkipLink } from "../../components/SkipLink";
import { ThemeToggle } from "../../components/ThemeToggle";
import { safeNextPath } from "../../auth/next";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { ForgotForm } from "./ForgotForm";
import { Notice } from "./Feedback";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { ResetForm } from "./ResetForm";
import { StageExitContext } from "./stageNav";
import { VerifyOtpForm } from "./VerifyOtpForm";

// One stage with five auth states (contract §6.1): /login, /register, /verify-otp,
// /forgot-password, /reset-password all render AuthStudio and pick the stage from the path.
const STAGE_BY_PATH: Record<string, SealStage> = {
  "/login": "login",
  "/register": "register",
  "/verify-otp": "otp",
  "/forgot-password": "forgot",
  "/reset-password": "reset",
};

const TITLES: Record<SealStage, string> = {
  login: "Log in",
  register: "Create your account",
  otp: "Verify your email",
  forgot: "Forgot password",
  reset: "Set a new password",
};

interface AuthLocationState {
  notice?: string;
  email?: string;
  mode?: string;
}

const ENTER_DURATION = 180;
const EXIT_DURATION = 120;
const EASE = "out(3)";

/**
 * Auth Studio (DESIGN-CONTRACT.md §6.1). The left stage holds the Liquid Login seal over the
 * lazy ink-wash backdrop (or its static poster); the right card holds the active stage form.
 * This is the only route that mounts AuthBackdrop, so three.js loads on auth routes only.
 */
export default function AuthStudio() {
  const location = useLocation();
  const [params] = useSearchParams();
  const stage: SealStage = STAGE_BY_PATH[location.pathname] ?? "login";
  const state = (location.state ?? {}) as AuthLocationState;
  const email = state.email ?? params.get("email") ?? "";
  const next = safeNextPath(params.get("next"));
  const notice = state.notice ?? "";

  useDocumentTitle(TITLES[stage]);

  const reducedMotion = usePrefersReducedMotion();
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const cardRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const exitAnimRef = useRef<{ cancel: () => void } | null>(null);
  const leavingRef = useRef(false);

  // Leaving a stage fades the card out (120 ms) before the navigation runs. Links and submits
  // both call this through StageExitContext; reduced motion navigates immediately.
  const exitThen = useCallback((action: () => void) => {
    const el = cardRef.current;
    if (!el || reducedRef.current || leavingRef.current) {
      action();
      return;
    }
    leavingRef.current = true;
    exitAnimRef.current = animate(el, {
      opacity: 0,
      duration: EXIT_DURATION,
      ease: EASE,
      onComplete: () => {
        leavingRef.current = false;
        action();
      },
    });
  }, []);

  // On a stage change (not first load): focus the h1 for screen readers, then fade and rise the
  // heading + form (180 ms). First load leaves focus at the top so the skip link is the first Tab
  // stop (contract §9.1). Skipped under reduced motion.
  const shownStageRef = useRef<SealStage | null>(null);
  useEffect(() => {
    if (shownStageRef.current !== null && shownStageRef.current !== stage) {
      headingRef.current?.focus({ preventScroll: true });
    }
    shownStageRef.current = stage;
    const el = cardRef.current;
    exitAnimRef.current?.cancel();
    exitAnimRef.current = null;
    leavingRef.current = false;
    if (!el) return;
    if (reducedRef.current) {
      el.style.opacity = "";
      el.style.transform = "";
      return;
    }
    const anim = animate(el, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: ENTER_DURATION,
      ease: EASE,
    });
    return () => {
      anim.cancel();
    };
  }, [stage]);

  const sub =
    stage === "login"
      ? "Open your mess khata."
      : stage === "otp"
        ? email
          ? `We sent a 6-digit code to ${email}.`
          : undefined
        : stage === "forgot"
          ? "Enter your email and we will send a 6-digit reset code."
          : stage === "reset"
            ? email
              ? `Choose a new password for ${email}.`
              : undefined
            : undefined;

  // OTP needs an email (from register or ?email=); Reset is reached from Forgot with the email.
  if (stage === "otp" && !email) return <Navigate to="/register" replace />;
  if (stage === "reset" && !email) return <Navigate to="/forgot-password" replace />;

  return (
    <StageExitContext.Provider value={exitThen}>
      <div className="relative min-h-dvh overflow-x-clip bg-bg">
        <SkipLink />
        <div className="absolute right-4 top-4 z-20">
          <ThemeToggle />
        </div>

        <main
          id="content"
          className="relative mx-auto grid min-h-dvh w-full max-w-[1440px] lg:grid-cols-[56fr_44fr]"
        >
          {/* Stage: ambient backdrop (or static poster) sits behind the seal and headline. */}
          <section className="relative flex min-w-0 flex-col justify-end overflow-hidden px-4 pb-8 pt-20 sm:px-8 lg:justify-center lg:px-16 lg:py-16">
            <AuthBackdrop />
            <div className="relative w-full min-w-0 max-w-[34rem]">
              <LiquidSeal
                stage={stage}
                className="mb-6 h-[96px] w-[96px] sm:mb-8 sm:h-[200px] sm:w-[200px] lg:h-[232px] lg:w-[232px]"
              />
              <p className="font-display text-[32px] leading-[1.08] font-medium text-ink sm:text-[44px] sm:tracking-[-0.02em] lg:text-[56px]">
                Your mess, in one open khata.
              </p>
              <p className="mt-4 hidden max-w-[34rem] text-[15px] leading-[22px] text-ink-2 sm:block">
                Meals, bazar, deposits and the month-end split, written down where every roommate
                can read it.
              </p>
              <p className="mt-4 text-sm text-ink-2">Split the bazar, not the friendship.</p>
            </div>
          </section>

          {/* Auth card: --surface, radius 20, padding 32, max-width 420, vertically centered. */}
          <section className="flex min-w-0 items-start justify-center px-4 pb-16 sm:px-8 lg:items-center lg:px-10 lg:py-16">
            <div className="w-full min-w-0 max-w-[420px] rounded-panel border border-line bg-surface p-5 shadow-card sm:p-8">
              <div ref={cardRef} className="flex min-w-0 flex-col">
                <h1
                  ref={headingRef}
                  tabIndex={-1}
                  className="font-display text-[28px] leading-[1.15] font-medium text-ink sm:text-[32px]"
                >
                  {TITLES[stage]}
                </h1>
                {sub ? <p className="mt-2 break-words text-[15px] text-ink-2">{sub}</p> : null}
                {notice ? (
                  <div className="mt-4">
                    <Notice>{notice}</Notice>
                  </div>
                ) : null}

                {stage === "login" ? <LoginForm /> : null}
                {stage === "register" ? <RegisterForm /> : null}
                {stage === "otp" ? <VerifyOtpForm email={email} next={next} /> : null}
                {stage === "forgot" ? <ForgotForm /> : null}
                {stage === "reset" ? <ResetForm email={email} next={next} /> : null}
              </div>

              <div className="mt-6 border-t border-line pt-4 text-center">
                <Link to="/about" className="link text-sm text-ink-2">
                  About &amp; Team
                </Link>
              </div>
            </div>
          </section>
        </main>
      </div>
    </StageExitContext.Provider>
  );
}
