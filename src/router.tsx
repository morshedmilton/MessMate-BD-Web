import { lazy, Suspense, type ReactNode } from "react";
import {
  createBrowserRouter,
  isRouteErrorResponse,
  Link,
  Navigate,
  Outlet,
  useLocation,
  useRouteError,
  useSearchParams,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { safeNextPath } from "./auth/next";
import { AppShell } from "./components/AppShell";
import { Logo } from "./components/Logo";
import { NoMessRecords } from "./components/NoMessRecords";
import { PageFallback } from "./components/PageFallback";
import { SkipLink } from "./components/SkipLink";
import { ThemeToggle } from "./components/ThemeToggle";

// Every page is its own lazy chunk (contract §8: route pages via React.lazy).
const AuthStudio = lazy(() => import("./pages/auth/AuthStudio"));
const HubPage = lazy(() => import("./pages/hub/HubPage"));
const InvitePage = lazy(() => import("./pages/invite/InvitePage"));
const MealsPage = lazy(() => import("./pages/meals/MealsPage"));
const BazarPage = lazy(() => import("./pages/bazar/BazarPage"));
const DepositsPage = lazy(() => import("./pages/bazar/DepositsPage"));
const BillsPage = lazy(() => import("./pages/billing/BillsPage"));
const StatementPage = lazy(() => import("./pages/billing/StatementPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

/** ThemeProvider lives in main.tsx above the router, so AuthProvider is the only provider here. */
function RootLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

function PublicFallback() {
  return (
    <div className="min-h-dvh bg-bg px-4 py-16">
      <div className="mx-auto w-full max-w-[1440px]">
        <PageFallback />
      </div>
    </div>
  );
}

/** Logged-in users visiting an auth route go to the validated ?next= or /hub (contract §4). */
function PublicOnly({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  if (isAuthenticated) {
    return <Navigate to={safeNextPath(params.get("next")) ?? "/hub"} replace />;
  }
  return <>{children}</>;
}

/** No token → /login?next=<path+search>. */
function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}

/**
 * Token present but the user has no mess (messId == null): the tab keeps its own page and shows
 * the honest "No records found" state, instead of bouncing every tab back to the Mess Hub.
 * Invitations stay on the Mess Hub and in the top notification bell.
 */
function RequireMess() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (user?.messId == null) return <NoMessRecords />;
  return <Outlet />;
}

/** Render/runtime error boundary for every route (includes a failed lazy chunk load). */
function RouteError() {
  const error = useRouteError();
  const detail = isRouteErrorResponse(error)
    ? `The server answered ${error.status}.`
    : "A part of the page did not load.";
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
        <h1 className="font-display text-[32px] leading-[1.15] font-medium text-ink sm:text-4xl">
          This page did not load.
        </h1>
        <p className="mt-3 text-[15px] text-ink-2">
          {detail} Reload the page, or go back to the hub.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
          <Link to="/hub" className="btn btn-secondary">
            Back to the hub
          </Link>
        </div>
      </main>
    </div>
  );
}

function authRoute(path: string) {
  return {
    path,
    element: (
      <PublicOnly>
        <Suspense fallback={<PublicFallback />}>
          <AuthStudio />
        </Suspense>
      </PublicOnly>
    ),
  };
}

function pageRoute(path: string, element: ReactNode) {
  return {
    path,
    element: <Suspense fallback={<PageFallback />}>{element}</Suspense>,
  };
}

function AboutRoute() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return (
      <AppShell>
        <Suspense fallback={<PageFallback />}>
          <AboutPage />
        </Suspense>
      </AppShell>
    );
  }

  return (
    <div className="min-h-dvh bg-bg">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-line bg-bg">
        <div className="mx-auto flex h-14 w-full min-w-0 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Logo to="/login" />
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="btn btn-primary btn-sm">
              Log in
            </Link>
          </div>
        </div>
      </header>
      <main
        id="content"
        className="mx-auto w-full min-w-0 max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      >
        <Suspense fallback={<PageFallback />}>
          <AboutPage />
        </Suspense>
      </main>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/hub" replace /> },

      // Auth Studio (public; PublicOnly bounces logged-in users to next or /hub)
      authRoute("login"),
      authRoute("register"),
      authRoute("verify-otp"),
      authRoute("forgot-password"),
      authRoute("reset-password"),

      // Invite preview slip: outside the app shell, public preview, accept needs login.
      {
        path: "invite/:token",
        element: (
          <Suspense fallback={<PublicFallback />}>
            <InvitePage />
          </Suspense>
        ),
      },

      // Public About & Team page (renders inside AppShell when logged in, public shell when logged out).
      {
        path: "about",
        element: <AboutRoute />,
      },

      // Authed app shell
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              pageRoute("hub", <HubPage />),
              {
                element: <RequireMess />,
                children: [
                  pageRoute("meals", <MealsPage />),
                  pageRoute("bazar", <BazarPage />),
                  pageRoute("deposits", <DepositsPage />),
                  pageRoute("bills", <BillsPage />),
                  pageRoute("statement", <StatementPage />),
                ],
              },
            ],
          },
        ],
      },

      // Unknown route
      {
        path: "*",
        element: (
          <Suspense fallback={<PublicFallback />}>
            <NotFoundPage />
          </Suspense>
        ),
      },
    ],
  },
]);
