import { ENABLE_M4_BILLING_API } from "../../config/features";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { StatementLive } from "./StatementLive";
import { StatementPreview } from "./StatementPreview";

/**
 * /statement — Monthly Statement (M4).
 * While ENABLE_M4_BILLING_API is false this returns the finished preview and mounts NO billing
 * hook, so zero requests go to /api/statements* (contract §12).
 */
export default function StatementPage() {
  useDocumentTitle("Monthly statement");
  if (!ENABLE_M4_BILLING_API) return <StatementPreview />;
  return <StatementLive />;
}
