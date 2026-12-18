import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { SkipLink } from "../components/SkipLink";
import { ThemeToggle } from "../components/ThemeToggle";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

/** Unknown route (contract §9.3): honest copy and one way back. */
export default function NotFoundPage() {
  useDocumentTitle("Page not found");
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-dvh bg-bg">
      <SkipLink />
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <main
        id="content"
        className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-center px-4 py-16 sm:px-6 lg:px-8"
      >
        <p className="font-mono text-xs text-ink-muted">404</p>
        <h1 className="mt-2 font-display text-[32px] leading-[1.15] font-medium text-ink sm:text-4xl">
          This page is not in the khata.
        </h1>
        <p className="mt-3 text-[15px] text-ink-2">The link may be old, or the page moved.</p>
        <div className="mt-6">
          <Link to={isAuthenticated ? "/hub" : "/login"} className="btn btn-primary">
            {isAuthenticated ? "Back to the hub" : "Log in"}
          </Link>
        </div>
      </main>
    </div>
  );
}
