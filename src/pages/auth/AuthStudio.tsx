import { useLocation } from "react-router-dom";
import { AuthBackdrop } from "../../components/AuthBackdrop";
import { SkipLink } from "../../components/SkipLink";
import { ThemeToggle } from "../../components/ThemeToggle";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

// One stage with five auth states (contract §6.1): /login, /register, /verify-otp,
// /forgot-password, /reset-password all render AuthStudio and pick the stage from the path.
const STAGES: Record<string, { title: string; sub?: string }> = {
  "/login": { title: "Log in", sub: "Open your mess khata." },
  "/register": { title: "Create your account" },
  "/verify-otp": { title: "Verify your email" },
  "/forgot-password": { title: "Forgot password" },
  "/reset-password": { title: "Set a new password" },
};

/**
 * Auth Studio shell. This is the ONLY route that imports AuthBackdrop, which dynamically loads
 * the three.js ink-wash chunk after idle (never on any other route, never under reduced motion).
 * The five forms and the Liquid Login seal are built in the auth screen pass.
 */
export default function AuthStudio() {
  const { pathname } = useLocation();
  const stage = STAGES[pathname] ?? STAGES["/login"];
  useDocumentTitle(stage.title);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      <SkipLink />
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <main
        id="content"
        className="relative mx-auto grid min-h-dvh w-full max-w-[1440px] lg:grid-cols-[56fr_44fr]"
      >
        {/* Stage: ambient backdrop (or static poster) sits behind the headline on the calm left side. */}
        <section className="relative flex flex-col justify-end overflow-hidden px-4 pb-8 pt-20 sm:px-8 lg:justify-center lg:px-16 lg:py-16">
          <AuthBackdrop />
          <div className="relative max-w-[34rem]">
            <p className="font-display text-[34px] leading-[1.05] font-medium text-ink sm:text-[44px] lg:text-[56px]">
              Your mess, in one open khata.
            </p>
            <p className="mt-4 hidden max-w-[34rem] text-[15px] leading-[22px] text-ink-2 sm:block">
              Meals, bazar, deposits and the month-end split, written down where every roommate can
              read it.
            </p>
            <p className="mt-4 text-sm text-ink-2">Split the bazar, not the friendship.</p>
          </div>
        </section>

        {/* Auth card: --surface, radius 20, padding 32, max-width 420, vertically centered. */}
        <section className="flex items-start justify-center px-4 pb-16 sm:px-8 lg:items-center lg:px-10 lg:py-16">
          <div className="w-full max-w-[420px] rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8">
            <h1
              tabIndex={-1}
              className="font-display text-[28px] leading-[1.15] font-medium text-ink sm:text-3xl"
            >
              {stage.title}
            </h1>
            {stage.sub ? <p className="mt-2 text-[15px] text-ink-2">{stage.sub}</p> : null}

            <p className="mt-6 rounded-card border border-line bg-surface-raised p-4 text-sm text-ink-2">
              This is the auth stage shell. The five forms and the ink seal are wired in the auth
              screen pass.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
