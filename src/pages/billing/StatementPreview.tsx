import { BillingPendingPreview } from "./M4PreviewBanner";

/** Monthly Statement preview (contract §6.8) — rendered while ENABLE_M4_BILLING_API is false. */
export function StatementPreview() {
  return <BillingPendingPreview title="Monthly statement" />;
}
