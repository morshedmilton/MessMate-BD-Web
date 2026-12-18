import { useEffect } from "react";

const SUFFIX = "MessMate BD";

/** Sets document.title to "{title} · MessMate BD" for the active route (contract §9.1). */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SUFFIX}` : SUFFIX;
  }, [title]);
}
