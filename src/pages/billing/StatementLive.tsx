import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useGenerateStatement, useMyStatement, useStatements } from "../../api/billing";
import { getErrorMessage } from "../../api/client";
import { useMess } from "../../api/mess";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { KhataRule } from "../../components/KhataRule";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatDateTime, formatMonthLabel } from "../../lib/dates";
import { balanceWord, formatMeals, formatSignedTaka, formatTaka } from "../../lib/money";
import { LiveError, LiveSkeleton } from "./LiveState";
import { MONTH_END_TABS } from "./M4PreviewBanner";

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="font-mono text-2xl leading-[1.05] font-medium tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/**
 * Live monthly statement view — mounted when ENABLE_M4_BILLING_API is true.
 * Shows summary KPIs (meal rate, total meals, meal cost, fixed bills), the full members table,
 * the logged-in member's "Your line" card via useMyStatement(month), and manager Generate action.
 */
export function StatementLive() {
  const { month } = useMonthParam();
  const { user, isManager } = useAuth();
  const statementsQuery = useStatements(month);
  const statements = statementsQuery.data ?? [];
  const myStatementQuery = useMyStatement(month, statementsQuery.isSuccess && statements.length > 0);
  const messQuery = useMess();
  const generate = useGenerateStatement();

  const monthLabel = formatMonthLabel(month);
  const myStatement = myStatementQuery.data ?? null;

  const nameOf = (userId: number, memberName?: string) => {
    const trimmed = memberName?.trim();
    if (trimmed) return trimmed;
    return messQuery.data?.members.find((member) => member.userId === userId)?.fullName ?? `Member #${userId}`;
  };

  const mealRate = statements.length > 0 ? statements[0].mealRate : 0;
  const totalMeals = statements.reduce((sum, s) => sum + s.totalMeals, 0);
  const totalMealCost = statements.reduce((sum, s) => sum + s.mealCost, 0);
  const totalUtility = statements.reduce((sum, s) => sum + s.utilityShare, 0);
  const balanceSum = statements.reduce((sum, s) => sum + s.finalBalance, 0);
  const balanced = Math.round(balanceSum * 100) === 0;

  function handleGenerate() {
    generate.mutate(month, {
      onSuccess: () => {
        toast(`Monthly statement generated for ${monthLabel}.`);
      },
    });
  }

  return (
    <div>
      <PageHeader
        title="Monthly statement"
        meta="Generated from approved bazar, meals, deposits, and fixed bills."
        actions={
          <>
            <MonthPicker />
            {isManager ? (
              <Button
                type="button"
                onClick={handleGenerate}
                disabled={generate.isPending}
                aria-busy={generate.isPending}
              >
                {generate.isPending ? "Generating…" : "Generate statement"}
              </Button>
            ) : null}
          </>
        }
      />
      <PageTabs label="Month end" items={MONTH_END_TABS} />

      {generate.isError ? (
        <p
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-control border border-line bg-surface-raised px-3 py-2 text-sm text-negative"
        >
          <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
          <span>{getErrorMessage(generate.error)}</span>
        </p>
      ) : null}

      {statementsQuery.isPending ? (
        <LiveSkeleton />
      ) : statementsQuery.isError ? (
        <LiveError message={getErrorMessage(statementsQuery.error)} onRetry={() => void statementsQuery.refetch()} />
      ) : statements.length === 0 ? (
        <Sheet>
          <EmptyState
            title="No statements recorded for this month yet"
            body={
              isManager
                ? "Generate it once meals, bazar, deposits, and utility bills are ready."
                : "The manager generates the statement at month end."
            }
          />
        </Sheet>
      ) : (
        <div className="flex flex-col gap-6">
          <dl aria-label="Statement summary" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <HeroStat label="Meal rate" value={`${formatTaka(mealRate)} / meal`} />
            <HeroStat label="Total meals" value={formatMeals(totalMeals)} />
            <HeroStat label="Total meal cost" value={formatTaka(totalMealCost)} />
            <HeroStat label="Fixed bills" value={formatTaka(totalUtility)} />
          </dl>

          <div className="grid gap-6 lg:grid-cols-3">
            <Sheet title={`Statement — ${monthLabel}`} className="lg:col-span-2">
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
                    const isYou = user?.userId === statement.userId;
                    const positive = statement.finalBalance >= 0;
                    return (
                      <tr key={statement.id} className={isYou ? "bg-accent-soft" : undefined}>
                        <td data-label="Member">
                          <span className="inline-flex flex-wrap items-center gap-2">
                            <span className="font-medium text-ink">
                              {nameOf(statement.userId, statement.memberName)}
                            </span>
                            {isYou ? (
                              <span className="rounded-keycap border border-line px-2 font-mono text-xs text-ink-2">
                                You
                              </span>
                            ) : null}
                          </span>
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
                <tfoot>
                  <tr>
                    <td colSpan={5} className="pb-0 text-right font-mono text-sm font-medium text-ink">
                      Balances add up to
                    </td>
                    <td
                      data-label="Balances add up to"
                      className={`pb-0 text-right font-mono text-[15px] font-medium tabular-nums ${
                        balanced ? "text-positive" : "text-negative"
                      }`}
                    >
                      {formatTaka(balanceSum)}
                    </td>
                  </tr>
                  <tr aria-hidden="true">
                    <td colSpan={6} className="rule-cell">
                      <KhataRule variant="double" />
                    </td>
                  </tr>
                </tfoot>
              </table>
            </Sheet>

            <div className="flex flex-col gap-6">
              <Sheet title="Your line">
                {myStatementQuery.isPending ? (
                  <div role="status" aria-busy="true" aria-label="Loading your statement" className="flex flex-col gap-3">
                    <div className="h-4 w-28 rounded-control bg-surface-raised" />
                    <div className="h-8 w-36 rounded-control bg-surface-raised" />
                    <div className="h-16 w-full rounded-control bg-surface-raised" />
                  </div>
                ) : myStatementQuery.isError ? (
                  <LiveError
                    message={getErrorMessage(myStatementQuery.error)}
                    onRetry={() => void myStatementQuery.refetch()}
                  />
                ) : myStatement ? (
                  <div>
                    <p className="text-sm text-ink-2">
                      {nameOf(myStatement.userId, myStatement.memberName)}
                    </p>
                    <p
                      className={`mt-2 font-mono text-[28px] leading-[1.05] font-medium tabular-nums ${
                        myStatement.finalBalance >= 0 ? "text-positive" : "text-negative"
                      }`}
                    >
                      {formatSignedTaka(myStatement.finalBalance)}
                    </p>
                    <p
                      className={`mt-1 text-sm font-medium ${
                        myStatement.finalBalance >= 0 ? "text-positive" : "text-negative"
                      }`}
                    >
                      {balanceWord(myStatement.finalBalance)}
                    </p>

                    <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-sm">
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-ink-2">Meals</dt>
                        <dd className="font-mono tabular-nums text-ink">{formatMeals(myStatement.totalMeals)}</dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-ink-2">Meal cost</dt>
                        <dd className="font-mono tabular-nums text-ink">{formatTaka(myStatement.mealCost)}</dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-ink-2">Utility share</dt>
                        <dd className="font-mono tabular-nums text-ink">{formatTaka(myStatement.utilityShare)}</dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-ink-2">Deposit</dt>
                        <dd className="font-mono tabular-nums text-ink">{formatTaka(myStatement.totalDeposit)}</dd>
                      </div>
                    </dl>

                    {myStatement.generatedAt ? (
                      <p className="mt-4 font-mono text-xs text-ink-muted">
                        Generated {formatDateTime(myStatement.generatedAt)}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-ink-2">No personal statement recorded for {monthLabel} yet.</p>
                )}
              </Sheet>

              <Sheet title="How this is worked out">
                <ul className="flex flex-col gap-2 text-sm text-ink-2">
                  <li>Meal rate = approved bazar ÷ total meals</li>
                  <li>Meal cost = your meals × meal rate</li>
                  <li>Utility share = fixed bills ÷ members (equal for everyone)</li>
                  <li>Balance = deposits − (meal cost + utility share)</li>
                </ul>
              </Sheet>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
