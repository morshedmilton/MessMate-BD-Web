import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { KhataRule } from "../../components/KhataRule";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatMonthLabel } from "../../lib/dates";
import { balanceWord, formatMeals, formatSignedTaka, formatTaka } from "../../lib/money";
import { M4PreviewBanner, MONTH_END_TABS } from "./M4PreviewBanner";
import { SAMPLE_BALANCE_SUM, SAMPLE_STATEMENT } from "./sample";

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-ink-2">{label}</span>
      <span className="font-mono text-2xl leading-[1.05] font-medium tabular-nums text-ink">{value}</span>
    </div>
  );
}

/**
 * Monthly Statement preview (contract §6.8) — the signature khata statement sheet.
 * Static, labelled sample data; zero network calls; no control pretends to save or generate.
 */
export function StatementPreview() {
  const { month } = useMonthParam();
  const { user } = useAuth();
  const monthLabel = formatMonthLabel(month);
  const isManager = user?.role === "MessManager";

  // Match the logged-in user's first name to a sample row so the "You" tag has a real target.
  const firstName = (user?.fullName ?? "").trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  // "Your line" shows the sample row for the current role (manager → Morshed, member → Rahim).
  const yourSample = isManager ? SAMPLE_STATEMENT.members[0] : SAMPLE_STATEMENT.members[1];
  const yourPositive = yourSample.balance >= 0;
  const balanced = Math.round(SAMPLE_BALANCE_SUM * 100) === 0;

  return (
    <div>
      <M4PreviewBanner />
      <PageHeader title="Monthly statement" actions={<MonthPicker />} />
      <PageTabs label="Month end" items={MONTH_END_TABS} />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <HeroStat label="Approved bazar" value={formatTaka(SAMPLE_STATEMENT.approvedBazar)} />
        <HeroStat label="Total meals" value={formatMeals(SAMPLE_STATEMENT.totalMeals)} />
        <HeroStat label="Meal rate" value={`${formatTaka(SAMPLE_STATEMENT.mealRate)} / meal`} />
        <HeroStat label="Fixed bills" value={formatTaka(SAMPLE_STATEMENT.fixedBills)} />
      </div>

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
              {SAMPLE_STATEMENT.members.map((member) => {
                const isYou = member.name.toLowerCase() === firstName;
                const positive = member.balance >= 0;
                return (
                  <tr key={member.name} className={isYou ? "bg-accent-soft" : undefined}>
                    <td data-label="Member">
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink">
                          {member.name}
                          {member.isManager ? " (manager)" : ""}
                        </span>
                        {isYou ? (
                          <span className="rounded-keycap border border-line px-2 font-mono text-xs text-ink-2">
                            You
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td data-label="Meals" className="text-right font-mono tabular-nums text-ink">
                      {formatMeals(member.meals)}
                    </td>
                    <td data-label="Meal cost" className="text-right font-mono tabular-nums text-ink">
                      {formatTaka(member.mealCost)}
                    </td>
                    <td data-label="Utility share" className="text-right font-mono tabular-nums text-ink">
                      {formatTaka(member.utilityShare)}
                    </td>
                    <td data-label="Deposit" className="text-right font-mono tabular-nums text-ink">
                      {formatTaka(member.deposit)}
                    </td>
                    <td data-label="Balance" className="text-right">
                      <span
                        className={`font-mono text-[15px] font-medium tabular-nums ${
                          positive ? "text-positive" : "text-negative"
                        }`}
                      >
                        {formatSignedTaka(member.balance)}
                      </span>{" "}
                      <span className={`text-xs ${positive ? "text-positive" : "text-negative"}`}>
                        {balanceWord(member.balance)}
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
                  className={`pb-0 text-right font-mono text-[15px] font-medium tabular-nums ${
                    balanced ? "text-positive" : "text-negative"
                  }`}
                >
                  {formatTaka(SAMPLE_BALANCE_SUM)}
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
          <Sheet title="How this is worked out">
            <ul className="flex flex-col gap-2 text-sm text-ink-2">
              <li>Meal rate = approved bazar ÷ total meals</li>
              <li>Meal cost = your meals × meal rate</li>
              <li>Utility share = fixed bills ÷ members (equal for everyone)</li>
              <li>Balance = deposits − (meal cost + utility share)</li>
              <li>Positive means the mess returns money to you. Negative means you pay the mess.</li>
            </ul>
          </Sheet>

          <Sheet title="Your line">
            <p className="text-sm text-ink-2">Sample member</p>
            <p
              className={`mt-2 font-mono text-[28px] leading-[1.05] font-medium tabular-nums ${
                yourPositive ? "text-positive" : "text-negative"
              }`}
            >
              {formatSignedTaka(yourSample.balance)}
            </p>
            <p className={`mt-1 text-sm font-medium ${yourPositive ? "text-positive" : "text-negative"}`}>
              {balanceWord(yourSample.balance)}
            </p>
            <p className="mt-2 font-mono text-xs text-ink-muted">Sample data</p>
          </Sheet>

          {isManager ? (
            <div className="flex flex-col gap-2">
              <Button type="button" disabled className="self-start" aria-describedby="statement-disabled-note">
                Generate statement
              </Button>
              <p id="statement-disabled-note" className="text-xs text-ink-muted">
                Available when billing is connected.
              </p>
            </div>
          ) : (
            <p className="text-sm text-ink-2">The manager generates the statement at month end.</p>
          )}
        </div>
      </div>
    </div>
  );
}
