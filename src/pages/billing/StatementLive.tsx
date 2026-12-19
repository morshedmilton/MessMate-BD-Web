import { useGenerateStatement, useStatements } from "../../api/billing";
import { getErrorMessage } from "../../api/client";
import { useMess } from "../../api/mess";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatMonthLabel } from "../../lib/dates";
import { balanceWord, formatMeals, formatSignedTaka, formatTaka } from "../../lib/money";
import { LiveError, LiveSkeleton } from "./LiveState";
import { MONTH_END_TABS } from "./M4PreviewBanner";

/**
 * Live statement view — mounted ONLY when ENABLE_M4_BILLING_API is true (M4 has merged).
 * The assumed DTOs are reconciled with the real controllers in the M4 resume wave
 * (see M4_HOOKUP_GUIDE.md).
 */
export function StatementLive() {
  const { month } = useMonthParam();
  const { isManager } = useAuth();
  const statementsQuery = useStatements(month);
  const messQuery = useMess();
  const generate = useGenerateStatement();
  const monthLabel = formatMonthLabel(month);
  const statements = statementsQuery.data ?? [];

  const nameOf = (userId: number) =>
    messQuery.data?.members.find((member) => member.userId === userId)?.fullName ?? `Member #${userId}`;

  return (
    <div>
      <PageHeader title="Monthly statement" actions={<MonthPicker />} />
      <PageTabs label="Month end" items={MONTH_END_TABS} />

      {statementsQuery.isPending ? (
        <LiveSkeleton />
      ) : statementsQuery.isError ? (
        <LiveError
          message={getErrorMessage(statementsQuery.error)}
          onRetry={() => void statementsQuery.refetch()}
        />
      ) : statements.length === 0 ? (
        <Sheet>
          <EmptyState
            title="No statements recorded for this month yet"
            body={
              isManager
                ? "Generate it once the month is closed."
                : "The manager generates the statement at month end."
            }
          />
        </Sheet>
      ) : (
        <Sheet title={`Statement — ${monthLabel}`}>
          <table className="khata-table">
            <thead>
              <tr>
                <th scope="col">Member</th>
                <th scope="col" className="text-right">
                  Meals
                </th>
                <th scope="col" className="text-right">
                  Meal cost
                </th>
                <th scope="col" className="text-right">
                  Utility share
                </th>
                <th scope="col" className="text-right">
                  Deposit
                </th>
                <th scope="col" className="text-right">
                  Balance
                </th>
              </tr>
            </thead>
            <tbody>
              {statements.map((statement) => {
                const positive = statement.finalBalance >= 0;
                return (
                  <tr key={statement.id}>
                    <td data-label="Member" className="font-medium text-ink">
                      {nameOf(statement.userId)}
                    </td>
                    <td data-label="Meals" className="text-right font-mono tabular-nums text-ink">
                      {formatMeals(statement.totalMeals)}
                    </td>
                    <td data-label="Meal cost" className="text-right font-mono tabular-nums text-ink">
                      {formatTaka(statement.mealCost)}
                    </td>
                    <td data-label="Utility share" className="text-right font-mono tabular-nums text-ink">
                      {formatTaka(statement.utilityShare)}
                    </td>
                    <td data-label="Deposit" className="text-right font-mono tabular-nums text-ink">
                      {formatTaka(statement.totalDeposit)}
                    </td>
                    <td data-label="Balance" className="text-right">
                      <span
                        className={`font-mono text-[15px] font-medium tabular-nums ${
                          positive ? "text-positive" : "text-negative"
                        }`}
                      >
                        {formatSignedTaka(statement.finalBalance)}
                      </span>{" "}
                      <span className={`text-xs ${positive ? "text-positive" : "text-negative"}`}>
                        {balanceWord(statement.finalBalance)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Sheet>
      )}

      {isManager ? (
        <div className="mt-6 flex flex-col items-start gap-2">
          <Button
            type="button"
            onClick={() => generate.mutate(month)}
            disabled={generate.isPending}
            aria-busy={generate.isPending}
          >
            {generate.isPending ? "Generating…" : "Generate statement"}
          </Button>
          {generate.isError ? (
            <p role="alert" className="text-sm text-negative">
              {getErrorMessage(generate.error)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
