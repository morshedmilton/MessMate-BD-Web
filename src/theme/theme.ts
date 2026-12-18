export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "mm-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function getStoredThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "light" || value === "dark" || value === "system") return value;
  } catch {
    // Storage blocked: fall back to the system preference.
  }
  return "system";
}

export function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference === "light" || preference === "dark") return preference;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

/** Stores the preference and applies the resolved value to <html data-theme>. */
export function applyThemePreference(preference: ThemePreference): void {
  document.documentElement.dataset.theme = resolveTheme(preference);
  try {
    localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Storage blocked: the choice still applies for this session.
  }
}
