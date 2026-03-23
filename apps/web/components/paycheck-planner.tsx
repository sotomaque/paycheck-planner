"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { categoryColors } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { CreatePaycheckDialog } from "./create-paycheck-dialog";
import { PaycheckCard } from "./paycheck-card";

export function PaycheckPlanner() {
  const trpc = useTRPC();
  const { data: paychecks } = useSuspenseQuery(trpc.paycheck.list.queryOptions());
  const [activeId, setActiveId] = useState<string | null>(
    () => paychecks.find((p) => p.highlight)?.id ?? paychecks[0]?.id ?? null,
  );

  return (
    <div className="max-w-lg mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-baseline justify-between">
          <h1 className="text-xs tracking-[0.3em] text-zinc-500 uppercase">Paycheck Planner</h1>
          <span className="text-[10px] text-zinc-600">ES / 2026</span>
        </div>
        <div className="h-px bg-zinc-800 mt-2" />
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-6 flex-wrap">
        {Object.entries(categoryColors).map(([key, val]) => (
          <div key={key} className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${val.dot}`} />
            <span className={`text-[10px] ${val.text}`}>{val.label}</span>
          </div>
        ))}
      </div>

      {/* Cards */}
      <div className="space-y-3">
        {paychecks.map((p) => (
          <PaycheckCard
            key={p.id}
            paycheck={p}
            active={activeId === p.id}
            onClick={() => setActiveId(activeId === p.id ? null : p.id)}
          />
        ))}
      </div>

      {/* Create */}
      <div className="mt-4">
        <CreatePaycheckDialog />
      </div>

      {/* Footer */}
      {paychecks.length > 0 && (
        <div className="mt-8 text-center text-[10px] text-zinc-700">click any card to expand</div>
      )}
    </div>
  );
}
