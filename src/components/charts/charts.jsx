"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";

const INCOME = "var(--chart-income)";
const EXPENSE = "var(--chart-expense)";
const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };

function TooltipCard({ title, rows, currency }) {
  return (
    <div className="min-w-40 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {title && <p className="mb-1.5 font-medium">{title}</p>}
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2.5 rounded-sm" style={{ backgroundColor: r.color }} />
            {r.label}
          </span>
          <span className="font-medium tabular-nums">{formatCurrency(r.value, currency)}</span>
        </div>
      ))}
    </div>
  );
}

export function SeriesLegend({ items }) {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/** Grouped bars: income vs expense per period. data: [{ label, income, expense }] */
export function IncomeExpenseChart({ data, currency, height = 280 }) {
  return (
    <div className="space-y-3">
      <SeriesLegend items={[{ label: "Income", color: INCOME }, { label: "Expenses", color: EXPENSE }]} />
      <div style={{ height }} role="img" aria-label="Income and expenses by period">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={AXIS}
              width={56}
              tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.6 }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <TooltipCard
                    title={label}
                    currency={currency}
                    rows={[
                      { label: "Income", value: payload[0]?.payload.income, color: INCOME },
                      { label: "Expenses", value: payload[0]?.payload.expense, color: EXPENSE },
                      { label: "Net", value: payload[0]?.payload.income - payload[0]?.payload.expense, color: "transparent" },
                    ]}
                  />
                ) : null
              }
            />
            <Bar dataKey="income" name="Income" fill={INCOME} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="expense" name="Expenses" fill={EXPENSE} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Single-series area: spending over time. data: [{ label, value }] */
export function SpendingTrendChart({ data, currency, height = 240, color = EXPENSE, name = "Spending" }) {
  return (
    <div style={{ height }} role="img" aria-label={`${name} over time`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} minTickGap={24} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={AXIS}
            width={56}
            tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
          />
          <Tooltip
            cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <TooltipCard title={label} currency={currency} rows={[{ label: name, value: payload[0].value, color }]} />
              ) : null
            }
          />
          <Area
            type="monotone"
            dataKey="value"
            name={name}
            stroke={color}
            strokeWidth={2}
            fill="url(#spendFill)"
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Donut + labelled list. data: [{ name, total, color }] (already folded into ≤ 7 slices). */
export function CategoryDonut({ data, currency, height = 220 }) {
  const total = data.reduce((s, d) => s + d.total, 0);
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,220px)_1fr]">
      <div className="relative" style={{ height }} role="img" aria-label="Spending by category">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="name"
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={data.length > 1 ? 1.5 : 0}
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <TooltipCard
                    currency={currency}
                    rows={[{ label: payload[0].name, value: payload[0].value, color: payload[0].payload.color }]}
                  />
                ) : null
              }
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="text-sm font-semibold tabular-nums">{formatCurrency(total, currency, { compact: true })}</span>
        </div>
      </div>
      <ul className="space-y-2.5">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-3 text-sm">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: d.color }} />
            <span className="min-w-0 flex-1 truncate">{d.name}</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {total > 0 ? Math.round((d.total / total) * 100) : 0}%
            </span>
            <span className="w-24 text-right font-medium tabular-nums">{formatCurrency(d.total, currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
