import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDate } from "../../lib/dates";
import { formatTaka } from "../../lib/money";
import { peakDay, type DayBucket } from "./ledgerMath";

// Lazy chunk: imported only by BazarPage through React.lazy, so recharts stays off /login and /hub (contract §8).

const X_TICKS = [1, 5, 10, 15, 20, 25, 30];
const MONO_TICK = { fill: "var(--ink-muted)", fontSize: 12, fontFamily: "var(--font-mono-stack)" };

function dateOfDay(month: string, day: number): string {
  return `${month}-${String(day).padStart(2, "0")}`;
}

interface DayTooltipProps {
  active?: boolean;
  month: string;
  payload?: ReadonlyArray<{ payload?: DayBucket }>;
}

/** Neutral tooltip (contract §6.5): date, ৳ amount, "{n} entries". */
function DayTooltip({ active, payload, month }: DayTooltipProps) {
  const bucket = active ? payload?.[0]?.payload : undefined;
  if (!bucket) return null;
  return (
    <div className="rounded-control border border-line bg-surface-raised px-3 py-2 shadow-card">
      <p className="font-mono text-xs text-ink-muted">{formatDate(dateOfDay(month, bucket.day))}</p>
      <p className="mt-1 font-mono text-sm font-medium tabular-nums text-ink">{formatTaka(bucket.amount)}</p>
      <p className="mt-1 font-mono text-xs text-ink-muted">
        {bucket.count} {bucket.count === 1 ? "entry" : "entries"}
      </p>
    </div>
  );
}

export default function BazarChart({ month, buckets }: { month: string; buckets: DayBucket[] }) {
  const peak = peakDay(buckets);
  const ticks = X_TICKS.filter((day) => day <= buckets.length);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={buckets} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis
          dataKey="day"
          ticks={ticks}
          tickLine={false}
          axisLine={{ stroke: "var(--line)" }}
          tickMargin={8}
          tick={MONO_TICK}
        />
        <YAxis
          width={92}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => formatTaka(Number(value))}
          tick={MONO_TICK}
        />
        <Tooltip
          isAnimationActive={false}
          cursor={{ fill: "var(--line)" }}
          content={(props) => (
            <DayTooltip active={props.active} payload={props.payload as DayTooltipProps["payload"]} month={month} />
          )}
        />
        <Bar dataKey="amount" radius={[2, 2, 0, 0]} isAnimationActive={false}>
          {buckets.map((bucket) => (
            <Cell
              key={bucket.day}
              fill={bucket.day === peak?.day ? "var(--accent)" : "var(--chart-bar)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
