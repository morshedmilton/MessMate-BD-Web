import { Field } from "../../components/Field";
import { describedBy, digitsOnly } from "./validation";

interface CodeFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

const CELLS = [0, 1, 2, 3, 4, 5];

/**
 * One real <input> styled as six ledger cells (contract §6.1): inputmode numeric,
 * autocomplete one-time-code, maxLength 6, paste-friendly. The cells are decorative; the
 * input sits invisibly on top and carries the focus, value and validity semantics.
 */
export function CodeField({ id, label, value, onChange, error }: CodeFieldProps) {
  const nextIndex = value.length < CELLS.length ? value.length : -1;
  return (
    <Field htmlFor={id} label={label} error={error}>
      <div className="relative rounded-control has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
        <div aria-hidden="true" className="flex gap-2">
          {CELLS.map((index) => {
            const char = value[index] ?? "";
            const active = !error && index === nextIndex;
            return (
              <span
                key={index}
                className={`flex h-12 min-w-0 flex-1 items-center justify-center rounded-control border bg-surface font-mono text-xl font-medium tabular-nums text-ink ${
                  error ? "border-negative" : active ? "border-accent" : "border-line-strong"
                }`}
              >
                {char}
              </span>
            );
          })}
        </div>
        <input
          id={id}
          name={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          maxLength={6}
          value={value}
          onChange={(event) => onChange(digitsOnly(event.target.value))}
          onPaste={(event) => {
            // maxLength would clip a formatted paste like "123 456" before the digits are cleaned.
            const pasted = event.clipboardData.getData("text");
            if (!pasted) return;
            event.preventDefault();
            onChange(digitsOnly(pasted));
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, undefined, error)}
          className="absolute inset-0 h-full w-full cursor-text rounded-control bg-transparent text-transparent caret-transparent opacity-0 focus-visible:outline-none"
        />
      </div>
    </Field>
  );
}
