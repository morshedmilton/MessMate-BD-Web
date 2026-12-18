import { Toaster } from "sonner";

/**
 * Sonner toaster host (contract §5): neutral tokens only — surface, ink, hairline, radius 14,
 * no close button, no colored icons. Used for transient confirmations and the free-tier wake toast.
 */
export function ToastHost() {
  return (
    <Toaster
      position="bottom-right"
      duration={4000}
      closeButton={false}
      richColors={false}
      toastOptions={{
        style: {
          background: "var(--surface)",
          color: "var(--ink)",
          border: "1px solid var(--line-strong)",
          borderRadius: "14px",
          boxShadow: "var(--shadow-float)",
          fontFamily: "var(--font-ui)",
          fontSize: "14px",
          lineHeight: "20px",
          padding: "12px 16px",
        },
      }}
    />
  );
}
