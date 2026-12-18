import { ENABLE_M4_BILLING_API } from "../../config/features";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { BillsLive } from "./BillsLive";
import { BillsPreview } from "./BillsPreview";

/**
 * /bills — Utility Bills (M4).
 * While ENABLE_M4_BILLING_API is false this returns the finished preview and mounts NO billing
 * hook, so zero requests go to /api/utilitybills* (contract §12).
 */
export default function BillsPage() {
  useDocumentTitle("Utility bills");
  if (!ENABLE_M4_BILLING_API) return <BillsPreview />;
  return <BillsLive />;
}
