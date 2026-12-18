import { useEffect, useRef, useState } from "react";
import { ENABLE_AUTH_BACKDROP } from "../config/features";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

// Lazy three.js ambient backdrop wrapper (contract §6.1).
// Imported ONLY by the auth route (AuthStudio). It renders the static ruled-paper poster
// immediately and schedules the dynamic import("../three/inkWash") after the form is interactive.
// three.js is NEVER loaded when: reduced motion, low-end device (cores/memory <= 4),
// Save-Data, WebGL fails, or the lazy chunk fails. In all those cases the poster stays.

interface BackdropHandle {
  dispose: () => void;
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

function deviceCanRunShader(): boolean {
  const nav = navigator as NavigatorWithHints;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4) return false;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) return false;
  if (nav.connection?.saveData === true) return false;
  return true;
}

/** requestIdleCallback with a 1500 ms timeout; setTimeout fallback for browsers without it. */
function scheduleIdle(callback: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(callback, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 1500);
  return () => window.clearTimeout(id);
}

export function AuthBackdrop({ className = "" }: { className?: string }) {
  const reducedMotion = usePrefersReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const [shaderOn, setShaderOn] = useState(false);

  useEffect(() => {
    if (!ENABLE_AUTH_BACKDROP || reducedMotion || !deviceCanRunShader()) {
      setShaderOn(false);
      return;
    }

    let cancelled = false;
    let handle: BackdropHandle | null = null;

    const cancelIdle = scheduleIdle(() => {
      // Dynamic import keeps three.js in its own chunk, loaded only on the auth route after idle.
      import("../three/inkWash")
        .then(({ mountInkWash }) => {
          if (cancelled || !hostRef.current) return;
          handle = mountInkWash(hostRef.current);
          setShaderOn(true);
        })
        .catch(() => {
          // WebGL context failed or the chunk did not load: keep the static poster.
          if (!cancelled) setShaderOn(false);
        });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      handle?.dispose();
      handle = null;
      setShaderOn(false);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      data-shader={shaderOn ? "on" : "off"}
      className={`auth-poster pointer-events-none absolute inset-0 overflow-hidden ${className}`.trim()}
    />
  );
}
