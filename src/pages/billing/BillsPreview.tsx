import { BillingPendingPreview } from "./M4PreviewBanner";

/** Utility Bills preview (contract §6.7) — rendered while ENABLE_M4_BILLING_API is false. */
export function BillsPreview() {
  return <BillingPendingPreview title="Utility bills" />;
}
