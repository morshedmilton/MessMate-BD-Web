import { createContext, useContext, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

// Stage changes fade the card out (120 ms) before navigating; AuthStudio provides the function.
// Links inside the forms go through StageLink so mouse clicks get the same exit fade while
// ctrl/cmd-click and middle-click keep their native new-tab behaviour.

export const StageExitContext = createContext<(action: () => void) => void>((action) => action());

export function useStageExit(): (action: () => void) => void {
  return useContext(StageExitContext);
}

interface StageLinkProps {
  to: string;
  state?: unknown;
  className?: string;
  children: ReactNode;
}

export function StageLink({ to, state, className, children }: StageLinkProps) {
  const exit = useStageExit();
  const navigate = useNavigate();
  return (
    <Link
      to={to}
      state={state}
      className={className}
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        exit(() => navigate(to, { state }));
      }}
    >
      {children}
    </Link>
  );
}
