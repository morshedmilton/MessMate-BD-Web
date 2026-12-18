import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { formatTaka } from "../../lib/money";
import type { MemberDepositTotal } from "./ledgerMath";

// Lazy chunk: imported only by DepositsPage through React.lazy, so recharts stays off /login and /hub (contract §8).

const ROW_HEIGHT = 44;
const CHART_PADDING = 24;

function shortName(name: string): string {
  return name.length > 16 ? `${name.slice(0, 15)}…` : name;
}

interface DepositChartProps {
  rows: MemberDepositTotal[];
  currentUserId: number;
}

/**
 * Horizontal bar chart, one row per mess member: Approved deposits in the month (contract §6.6).
 * Current user's bar is --accent, everyone else --chart-bar; no grid, no legend.
 * Height is fixed at members x 44 + 24 so the sheet never jumps.
 */
export default function DepositChart({ rows, currentUserId }: DepositChartProps) {
  const height = rows.length * ROW_HEIGHT + CHART_PADDING;
  const highest = rows.reduce((max, row) => Math.max(max, row.total), 0);

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 88, bottom: 0, left: 0 }}>
          <XAxis type="number" hide domain={[0, highest > 0 ? highest : 1]} />
          <YAxis
            type="category"
            dataKey="name"
            width={132}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: string) => shortName(String(value))}
            tick={{ fill: "var(--ink-muted)", fontSize: 12, fontFamily: "var(--font-mono-stack)" }}
          />
          <Bar dataKey="total" barSize={20} radius={[0, 2, 2, 0]} isAnimationActive={false}>
            {rows.map((row) => (
              <Cell
                key={row.userId}
                fill={row.userId === currentUserId ? "var(--accent)" : "var(--chart-bar)"}
              />
            ))}
            <LabelList
              dataKey="total"
              position="right"
              offset={8}
              formatter={(label) => formatTaka(Number(label))}
              fill="var(--ink-2)"
              fontSize={12}
              fontFamily="var(--font-mono-stack)"
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
