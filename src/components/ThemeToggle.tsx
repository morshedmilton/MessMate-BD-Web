import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../theme/ThemeProvider";
import type { ThemePreference } from "../theme/theme";

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

/**
 * Compact 3-option theme segmented control (contract §3.1): Sun / Moon / Monitor, 16px, Lucide only.
 * Native radio inputs in a role="radiogroup" so arrow keys work; the active segment is raised.
 */
export function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex items-center gap-0.5 rounded-control border border-line bg-surface p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <label
            key={value}
            className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] transition-colors duration-150 ease-soft has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
              active
                ? "bg-surface-raised text-ink ring-1 ring-line-strong ring-inset"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <input
              type="radio"
              name="mm-theme-toggle"
              value={value}
              checked={active}
              onChange={() => setPreference(value)}
              aria-label={label}
              className="sr-only outline-none"
            />
            <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
          </label>
        );
      })}
    </div>
  );
}
