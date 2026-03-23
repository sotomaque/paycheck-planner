"use client";

import { addMonths } from "date-fns";
import { useState } from "react";
import { type CategoryKey, categoryColors, fmtFull } from "@/lib/format";

type PaycheckData = {
  id: string;
  date: string | Date;
  incomes: { amount: number }[];
  allocations: {
    label: string;
    amount: number;
    actualAmount: number | null;
    category: CategoryKey;
    parentId: string | null;
  }[];
};

const periods = [
  { label: "1mo", months: 1 },
  { label: "3mo", months: 3 },
  { label: "6mo", months: 6 },
  { label: "All", months: 0 },
] as const;

export function AnalysisSidebar({ paychecks }: { paychecks: PaycheckData[] }) {
  const [periodMonths, setPeriodMonths] = useState(3);

  const now = new Date();
  const cutoff = periodMonths > 0 ? addMonths(now, periodMonths) : null;

  const filtered = paychecks.filter((p) => {
    const d = new Date(p.date);
    if (d < now) return false;
    if (cutoff && d > cutoff) return false;
    return true;
  });

  // Aggregate by category
  const byCategory = new Map<CategoryKey, number>();
  // Aggregate by label
  const byLabel = new Map<string, { amount: number; category: CategoryKey }>();

  let totalIncome = 0;
  let totalAllocated = 0;
  let totalActual = 0;
  let hasActuals = false;

  for (const p of filtered) {
    totalIncome += p.incomes.reduce((s, i) => s + i.amount, 0);

    for (const a of p.allocations) {
      if (a.parentId) continue; // skip children
      totalAllocated += a.amount;
      if (a.actualAmount != null) {
        totalActual += a.actualAmount;
        hasActuals = true;
      }
      byCategory.set(a.category, (byCategory.get(a.category) ?? 0) + a.amount);

      const existing = byLabel.get(a.label);
      if (existing) {
        existing.amount += a.amount;
      } else {
        byLabel.set(a.label, { amount: a.amount, category: a.category });
      }
    }
  }

  const categoryEntries = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const labelEntries = [...byLabel.entries()].sort((a, b) => b[1].amount - a[1].amount);

  if (paychecks.length === 0) return null;

  return (
    <div className="sticky top-6 space-y-6">
      <div>
        <h2 className="text-[10px] text-zinc-500 tracking-widest uppercase mb-3">Analysis</h2>

        {/* Period selector */}
        <div className="flex gap-1 mb-4">
          {periods.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setPeriodMonths(p.months)}
              className={`px-2.5 py-1 rounded text-[10px] transition-colors ${
                periodMonths === p.months
                  ? "bg-zinc-700 text-zinc-200"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="text-xs text-zinc-600 italic">No upcoming paychecks in this period</p>
        ) : (
          <div className="space-y-5">
            {/* Summary */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-xs text-zinc-500">Income</span>
                <span className="text-xs font-bold text-zinc-200">{fmtFull(totalIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-zinc-500">Allocated</span>
                <span className="text-xs font-bold text-zinc-200">{fmtFull(totalAllocated)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-zinc-500">Unallocated</span>
                <span
                  className={`text-xs font-bold ${
                    totalIncome - totalAllocated >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {fmtFull(totalIncome - totalAllocated)}
                </span>
              </div>
              <div className="text-[10px] text-zinc-600">
                {filtered.length} paycheck{filtered.length !== 1 ? "s" : ""}
              </div>
            </div>

            {/* Planned vs Actual */}
            {hasActuals && (
              <div className="space-y-2">
                <p className="text-[10px] text-zinc-500 tracking-widest uppercase">
                  Planned vs Actual
                </p>
                <div className="flex justify-between">
                  <span className="text-xs text-zinc-500">Planned</span>
                  <span className="text-xs text-zinc-300">{fmtFull(totalAllocated)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-zinc-500">Actual</span>
                  <span className="text-xs text-zinc-300">{fmtFull(totalActual)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-zinc-500">Variance</span>
                  <span
                    className={`text-xs font-bold ${
                      totalActual <= totalAllocated ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {totalActual - totalAllocated > 0 ? "+" : ""}
                    {fmtFull(totalActual - totalAllocated)}
                  </span>
                </div>
              </div>
            )}

            {/* By category */}
            {categoryEntries.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] text-zinc-500 tracking-widest uppercase">By Category</p>
                {categoryEntries.map(([cat, amount]) => {
                  const c = categoryColors[cat];
                  const pct = totalAllocated > 0 ? (amount / totalAllocated) * 100 : 0;
                  return (
                    <div key={cat}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
                          <span className={`text-xs ${c.text}`}>{c.label}</span>
                        </div>
                        <span className={`text-xs font-bold ${c.text}`}>{fmtFull(amount)}</span>
                      </div>
                      <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${c.dot}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* By label */}
            {labelEntries.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] text-zinc-500 tracking-widest uppercase">By Allocation</p>
                {labelEntries.map(([label, { amount, category }]) => {
                  const c = categoryColors[category];
                  return (
                    <div key={label} className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1 h-1 rounded-full ${c.dot}`} />
                        <span className="text-xs text-zinc-400">{label}</span>
                      </div>
                      <span className="text-xs text-zinc-300">{fmtFull(amount)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
