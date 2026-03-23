"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useTRPC } from "@/lib/trpc/client";

type AllocationInput = {
  id: number;
  label: string;
  amount: string;
  category: "FIXED" | "SAVINGS" | "TRANSFER" | "DEBT";
};

type IncomeInput = { id: number; label: string; amount: string };

export function CreatePaycheckDialog() {
  const nextId = useRef(1);
  const getId = () => nextId.current++;

  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [date, setDate] = useState("");
  const [incomes, setIncomes] = useState<IncomeInput[]>([
    { id: getId(), label: "Paycheck", amount: "" },
  ]);
  const [allocations, setAllocations] = useState<AllocationInput[]>([]);
  const [todos, setTodos] = useState<{ id: number; label: string }[]>([]);
  const [newTodo, setNewTodo] = useState("");

  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const create = useMutation(
    trpc.paycheck.create.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: trpc.paycheck.list.queryKey() });
        toast.success("Paycheck created");
        reset();
        setOpen(false);
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  function reset() {
    setLabel("");
    setDate("");
    setIncomes([{ id: getId(), label: "Paycheck", amount: "" }]);
    setAllocations([]);
    setTodos([]);
    setNewTodo("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate({
      label,
      date: new Date(date),
      incomes: incomes
        .filter((i) => i.label && i.amount)
        .map((i) => ({ label: i.label, amount: Number(i.amount) })),
      allocations: allocations
        .filter((a) => a.label && a.amount)
        .map((a) => ({
          label: a.label,
          amount: Number(a.amount),
          category: a.category,
          children: [],
        })),
      todos: todos.map((t) => t.label),
    });
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        type="button"
        className="w-full rounded-xl border border-dashed border-zinc-700 py-4 text-xs text-zinc-500 hover:border-zinc-500 hover:text-zinc-300 transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="w-3.5 h-3.5" />
        Add Paycheck
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-600 bg-zinc-900/80 p-5 space-y-4"
    >
      <div className="flex justify-between items-center">
        <h3 className="text-xs text-zinc-400 tracking-widest uppercase">New Paycheck</h3>
        <button
          type="button"
          onClick={() => {
            reset();
            setOpen(false);
          }}
          className="text-zinc-500 hover:text-zinc-300"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Label & Date */}
      <div className="grid grid-cols-2 gap-3">
        <input
          type="text"
          placeholder="Label (e.g. APR 1)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          required
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
        />
      </div>

      {/* Incomes */}
      <div className="space-y-2">
        <p className="text-[10px] text-zinc-500 tracking-widest uppercase">Income Sources</p>
        {incomes.map((inc, i) => (
          <div key={inc.id} className="flex gap-2">
            <input
              type="text"
              placeholder="Source"
              value={inc.label}
              onChange={(e) => {
                const next = [...incomes];
                next[i] = { ...inc, label: e.target.value };
                setIncomes(next);
              }}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
            <input
              type="number"
              placeholder="Amount"
              value={inc.amount}
              onChange={(e) => {
                const next = [...incomes];
                next[i] = { ...inc, amount: e.target.value };
                setIncomes(next);
              }}
              className="w-28 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
            {incomes.length > 1 && (
              <button
                type="button"
                onClick={() => setIncomes(incomes.filter((_, j) => j !== i))}
                className="text-zinc-600 hover:text-zinc-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setIncomes([...incomes, { id: getId(), label: "", amount: "" }])}
          className="text-[10px] text-zinc-500 hover:text-zinc-300"
        >
          + Add source
        </button>
      </div>

      {/* Allocations */}
      <div className="space-y-2">
        <p className="text-[10px] text-zinc-500 tracking-widest uppercase">Allocations</p>
        {allocations.map((alloc, i) => (
          <div key={alloc.id} className="flex gap-2">
            <input
              type="text"
              placeholder="Label"
              value={alloc.label}
              onChange={(e) => {
                const next = [...allocations];
                next[i] = { ...alloc, label: e.target.value };
                setAllocations(next);
              }}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
            <input
              type="number"
              placeholder="Amount"
              value={alloc.amount}
              onChange={(e) => {
                const next = [...allocations];
                next[i] = { ...alloc, amount: e.target.value };
                setAllocations(next);
              }}
              className="w-24 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
            />
            <select
              value={alloc.category}
              onChange={(e) => {
                const next = [...allocations];
                next[i] = {
                  ...alloc,
                  category: e.target.value as AllocationInput["category"],
                };
                setAllocations(next);
              }}
              className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
            >
              <option value="FIXED">Fixed</option>
              <option value="SAVINGS">Savings</option>
              <option value="TRANSFER">Transfer</option>
              <option value="DEBT">Debt</option>
            </select>
            <button
              type="button"
              onClick={() => setAllocations(allocations.filter((_, j) => j !== i))}
              className="text-zinc-600 hover:text-zinc-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setAllocations([
              ...allocations,
              { id: getId(), label: "", amount: "", category: "FIXED" },
            ])
          }
          className="text-[10px] text-zinc-500 hover:text-zinc-300"
        >
          + Add allocation
        </button>
      </div>

      {/* Todos */}
      <div className="space-y-2">
        <p className="text-[10px] text-zinc-500 tracking-widest uppercase">To-Dos</p>
        {todos.map((t) => (
          <div key={t.id} className="flex items-center gap-2">
            <span className="text-xs text-zinc-400 flex-1">{t.label}</span>
            <button
              type="button"
              onClick={() => setTodos(todos.filter((todo) => todo.id !== t.id))}
              className="text-zinc-600 hover:text-zinc-400"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Add a to-do"
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newTodo.trim()) {
                e.preventDefault();
                setTodos([...todos, { id: getId(), label: newTodo.trim() }]);
                setNewTodo("");
              }
            }}
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
          />
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={create.isPending}
        className="w-full bg-zinc-100 text-zinc-900 rounded-lg py-2.5 text-xs font-bold tracking-wider hover:bg-white transition-colors disabled:opacity-50"
      >
        {create.isPending ? "Creating..." : "Create Paycheck"}
      </button>
    </form>
  );
}
