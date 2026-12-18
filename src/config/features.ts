// Shared feature flags. Plain booleans on purpose: no config loader, no env indirection.

// The single switch for Member 4's billing API (utility bills + monthly statements).
// Stays false until the M4 backend is merged and reconciled with src/api/billing.ts.
// See M4_HOOKUP_GUIDE.md before flipping it.
export const ENABLE_M4_BILLING_API: boolean = false;

// The auth-route ink-wash shader. Off = the auth stage always shows the static ruled-paper poster.
// Even when on, low-end devices, Save-Data and reduced-motion users get the poster too.
export const ENABLE_AUTH_BACKDROP: boolean = true;

// Lenis smooth scrolling is installed but stays unused: no scroll hijacking in an app (contract §8).
export const ENABLE_SMOOTH_SCROLL: boolean = false;
