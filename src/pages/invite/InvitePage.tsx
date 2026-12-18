import { SkipLink } from "../../components/SkipLink";
import { ThemeToggle } from "../../components/ThemeToggle";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

/** /invite/:token — public invite preview slip. Wired with the live preview call in the hub pass. */
export default function InvitePage() {
  useDocumentTitle("Mess invitation");
  return (
    <div className="relative min-h-dvh bg-bg">
      <SkipLink />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <main id="content" className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col justify-center px-4 py-16">
        <div className="rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8">
          <p className="font-mono text-xs text-ink-muted">Mess invitation</p>
          <h1 className="mt-1 font-display text-[28px] leading-[1.15] font-medium text-ink sm:text-4xl">
            Invitation preview
          </h1>
          <p className="mt-3 text-sm text-ink-2">
            The invite slip and the log-in gate are wired in the hub pass.
          </p>
        </div>
      </main>
    </div>
  );
}
