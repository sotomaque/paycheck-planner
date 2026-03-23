"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addDays } from "date-fns";
import { CopyPlus, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type CategoryKey, categoryColors, fmt } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";
import { EditPaycheckForm } from "./edit-paycheck-form";

type Paycheck = {
  id: string;
  label: string;
  date: string | Date;
  notes: string[];
  highlight: boolean;
  incomes: { id: string; label: string; amount: number }[];
  allocations: {
    id: string;
    label: string;
    amount: number;
    actualAmount: number | null;
    category: CategoryKey;
    parentId: string | null;
    children: {
      id: string;
      label: string;
      amount: number;
      actualAmount: number | null;
      category: CategoryKey;
    }[];
  }[];
  todos: { id: string; label: string; done: boolean }[];
};

function TodoItem({
  todo,
  onToggle,
}: {
  todo: { id: string; label: string; done: boolean };
  onToggle: () => void;
}) {
  return (
    <button onClick={onToggle} className="flex items-center gap-2 text-left group" type="button">
      <span
        className={`w-3.5 h-3.5 rounded-sm border flex-shrink-0 flex items-center justify-center transition-all ${
          todo.done
            ? "bg-emerald-500 border-emerald-500"
            : "border-zinc-600 group-hover:border-zinc-400"
        }`}
      >
        {todo.done && (
          <svg
            className="w-2.5 h-2.5 text-black"
            fill="none"
            viewBox="0 0 10 10"
            aria-hidden="true"
          >
            <path
              d="M1.5 5l2.5 2.5 4.5-4.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <span
        className={`text-xs transition-all ${
          todo.done ? "line-through text-zinc-600" : "text-zinc-400 group-hover:text-zinc-200"
        }`}
      >
        {todo.label}
      </span>
    </button>
  );
}

export function PaycheckCard({
  paycheck,
  active,
  onClick,
}: {
  paycheck: Paycheck;
  active: boolean;
  onClick: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const toggleTodo = useMutation(
    trpc.paycheck.toggleTodo.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: trpc.paycheck.list.queryKey() });
      },
    }),
  );

  const duplicatePaycheck = useMutation(
    trpc.paycheck.duplicate.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: trpc.paycheck.list.queryKey() });
        toast.success("Paycheck duplicated");
      },
    }),
  );

  const topAllocations = paycheck.allocations.filter((a) => !a.parentId);
  const totalIncome = paycheck.incomes.reduce((s, i) => s + i.amount, 0);
  const totalOut = topAllocations.reduce((s, a) => s + a.amount, 0);
  const unallocated = totalIncome - totalOut;

  return (
    <div
      className={`rounded-xl border transition-all duration-200 ${
        paycheck.highlight
          ? "border-zinc-400 bg-zinc-800/80"
          : active
            ? "border-zinc-500 bg-zinc-800/60"
            : "border-zinc-700/60 bg-zinc-900/60 hover:border-zinc-600"
      }`}
    >
      {/* Header */}
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left px-5 pt-4 pb-3 flex items-center justify-between border-b border-zinc-700/50 cursor-pointer"
      >
        <div className="flex items-center gap-3">
          {paycheck.highlight && (
            <span className="text-[10px] bg-zinc-100 text-zinc-900 px-1.5 py-0.5 rounded font-bold tracking-wider">
              NOW
            </span>
          )}
          <span className="text-sm font-bold text-zinc-100 tracking-widest">{paycheck.label}</span>
        </div>
        <span className="text-lg font-bold text-zinc-100">{fmt(totalIncome)}</span>
      </button>

      {/* Expanded detail */}
      {active && !editing && (
        <div className="px-5 py-4 space-y-4">
          {/* Income sources */}
          {paycheck.incomes.length > 1 && (
            <div className="space-y-1">
              <p className="text-[10px] text-zinc-500 tracking-widest uppercase mb-2">Income</p>
              {paycheck.incomes.map((inc) => (
                <div key={inc.id} className="flex justify-between">
                  <span className="text-xs text-zinc-400">{inc.label}</span>
                  <span className="text-xs text-zinc-300">{fmt(inc.amount)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Notes */}
          {paycheck.notes.length > 0 && (
            <div className="text-xs text-zinc-500 italic whitespace-pre-wrap">
              {paycheck.notes[0]}
            </div>
          )}

          {/* Allocations */}
          <div className="space-y-2">
            <p className="text-[10px] text-zinc-500 tracking-widest uppercase">Allocations</p>
            {topAllocations.map((a) => {
              const c = categoryColors[a.category];
              return (
                <div key={a.id}>
                  <div className={`flex items-center justify-between rounded-lg px-3 py-2 ${c.bg}`}>
                    <div className="flex items-center gap-2">
                      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
                      <span className={`text-xs ${c.text}`}>{a.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${c.text}`}>{fmt(a.amount)}</span>
                      {a.actualAmount != null && (
                        <>
                          <span className="text-[10px] text-zinc-600">→</span>
                          <span
                            className={`text-xs font-bold ${
                              a.actualAmount <= a.amount ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {fmt(a.actualAmount)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {a.children.length > 0 && (
                    <div className="ml-6 mt-1 space-y-1">
                      {a.children.map((s) => (
                        <div key={s.id} className="flex justify-between px-2">
                          <span className="text-[11px] text-zinc-500">↳ {s.label}</span>
                          <span className="text-[11px] text-zinc-500">{fmt(s.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Unallocated */}
          <div className="flex justify-between border-t border-zinc-700/50 pt-3">
            <span className="text-xs text-zinc-500">Unallocated</span>
            <span
              className={`text-xs font-bold ${
                unallocated === 0
                  ? "text-zinc-500"
                  : unallocated > 0
                    ? "text-emerald-400"
                    : "text-rose-400"
              }`}
            >
              {unallocated >= 0 ? "+" : ""}
              {fmt(unallocated)}
            </span>
          </div>

          {/* Todos */}
          {paycheck.todos.length > 0 && (
            <div className="border-t border-zinc-700/50 pt-3 space-y-2">
              <p className="text-[10px] text-zinc-500 tracking-widest uppercase mb-2">To-Do</p>
              {paycheck.todos.map((t) => (
                <TodoItem key={t.id} todo={t} onToggle={() => toggleTodo.mutate({ id: t.id })} />
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="border-t border-zinc-700/50 pt-3 flex gap-4">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              <Pencil className="w-3 h-3" />
              Edit
            </button>
            <button
              type="button"
              onClick={() =>
                duplicatePaycheck.mutate({
                  id: paycheck.id,
                  date: addDays(new Date(paycheck.date), 14),
                })
              }
              disabled={duplicatePaycheck.isPending}
              className="flex items-center gap-1.5 text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors disabled:opacity-50"
            >
              <CopyPlus className="w-3 h-3" />
              {duplicatePaycheck.isPending ? "Duplicating..." : "Duplicate"}
            </button>
          </div>
        </div>
      )}

      {/* Edit form */}
      {active && editing && (
        <EditPaycheckForm paycheck={paycheck} onClose={() => setEditing(false)} />
      )}

      {/* Collapsed summary bar */}
      {!active && (
        <button
          type="button"
          onClick={onClick}
          className="w-full text-left px-5 py-3 flex gap-2 flex-wrap cursor-pointer"
        >
          {topAllocations.map((a) => {
            const c = categoryColors[a.category];
            return (
              <span key={a.id} className={`text-[10px] px-2 py-0.5 rounded ${c.bg} ${c.text}`}>
                {a.label} {fmt(a.amount)}
              </span>
            );
          })}
        </button>
      )}
    </div>
  );
}
