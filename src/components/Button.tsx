import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** Shared button (contract §5). Styles live in index.css (.btn, .btn-*). Defaults to type="button". */
export function Button({ variant = "primary", size = "md", className = "", type = "button", ...rest }: ButtonProps) {
  const sizeClass = size === "sm" ? " btn-sm" : size === "lg" ? " btn-lg" : "";
  return <button type={type} className={`btn btn-${variant}${sizeClass} ${className}`.trim()} {...rest} />;
}
