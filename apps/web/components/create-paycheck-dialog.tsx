"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Calendar } from "@workspace/ui/components/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@workspace/ui/components/popover";
import { format } from "date-fns";
import { CalendarIcon, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { type CategoryKey, fmtFull } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";

type AllocationInput = {
  id: number;
  label: string;
  amount: string;
  category: CategoryKey;
};

type IncomeInput = { id: number; label: string; amount: string };

type LastPaycheck = {
  label: string;
  incomes: { label: string; amount: number }[];
  allocations: {
    label: string;
    amount: number;
    category: CategoryKey;
    parentId: string | null;
  }[];
} | null;

export function CreatePaycheckDialog({ lastPaycheck }: { lastPaycheck?: LastPaycheck }) {
  const nextId = useRef(1);
  const getId = () => nextId.current++;

  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [date, setDate] = useState<Date | undefined>(undefined);

  // Cadence series
  const [seriesMode, setSeriesMode] = useState(false);
  const [cadence, setCadence] = useState<"biweekly" | "monthly" | "semimonthly">("biweekly");
  const [count, setCount] = useState(6);

  const [incomes, setIncomes] = useState<IncomeInput[]>([
    { id: getId(), label: "Paycheck", amount: "" },
  ]);
  const [allocations, setAllocations] = useState<AllocationInput[]>([]);
  const [todos, setTodos] = useState<{ id: number; label: string }[]>([]);
  const [newTodo, setNewTodo] = useState("");
  const [prefilled, setPrefilled] = useState(false);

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

  const batchCreate = useMutation(
    trpc.paycheck.batchCreate.mutationOptions({
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: trpc.paycheck.list.queryKey() });
        toast.success(`${data.length} paychecks created`);
        reset();
        setOpen(false);
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  function reset() {
    setLabel("");
    setDate(undefined);
    setSeriesMode(false);
    setCadence("biweekly");
    setCount(6);
    setIncomes([{ id: getId(), label: "Paycheck", amount: "" }]);
    setAllocations([]);
    setTodos([]);
    setNewTodo("");
    setPrefilled(false);
  }

  function handleOpen() {
    setOpen(true);
    if (lastPaycheck) {
      setIncomes(
        lastPaycheck.incomes.map((i) => ({
          id: getId(),
          label: i.label,
          amount: String(i.amount),
        })),
      );
      const topAllocs = lastPaycheck.allocations.filter((a) => !a.parentId);
      if (topAllocs.length > 0) {
        setAllocations(
          topAllocs.map((a) => ({
            id: getId(),
            label: a.label,
            amount: String(a.amount),
            category: a.category,
          })),
        );
      }
      setPrefilled(true);
    }
  }

  function clearPrefill() {
    setIncomes([{ id: getId(), label: "Paycheck", amount: "" }]);
    setAllocations([]);
    setPrefilled(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;

    const parsedIncomes = incomes
      .filter((i) => i.label && i.amount)
      .map((i) => ({ label: i.label, amount: Number(i.amount) }));
    const parsedAllocations = allocations
      .filter((a) => a.label && a.amount)
      .map((a) => ({ label: a.label, amount: Number(a.amount), category: a.category }));
    const parsedTodos = todos.map((t) => t.label);

    if (seriesMode) {
      batchCreate.mutate({
        startDate: date,
        cadence,
        count,
        incomes: parsedIncomes,
        allocations: parsedAllocations,
        todos: parsedTodos,
      });
    } else {
      create.mutate({
        label,
        date,
        incomes: parsedIncomes,
        allocations: parsedAllocations.map((a) => ({ ...a, children: [] })),
        todos: parsedTodos,
      });
    }
  }

  const isPending = create.isPending || batchCreate.isPending;

  if (!open) {
    return (
      <button
        onClick={handleOpen}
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

      {/* Prefill indicator */}
      {prefilled && (
        <div className="flex items-center justify-between bg-zinc-800/50 rounded-lg px-3 py-2">
          <span className="text-[10px] text-zinc-500">
            Prefilled from <span className="text-zinc-400">{lastPaycheck?.label}</span>
          </span>
          <button
            type="button"
            onClick={clearPrefill}
            className="text-[10px] text-zinc-500 hover:text-zinc-300"
          >
            Clear
          </button>
        </div>
      )}

      {/* Series toggle */}
      <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
        <input
          type="checkbox"
          checked={seriesMode}
          onChange={(e) => setSeriesMode(e.target.checked)}
          className="rounded border-zinc-600"
        />
        Generate series
      </label>

      {/* Label & Date */}
      <div className="grid grid-cols-2 gap-3">
        {!seriesMode && (
          <input
            type="text"
            placeholder="Label (e.g. APR 1)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required={!seriesMode}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
          />
        )}
        {seriesMode && (
          <div className="flex gap-2">
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as typeof cadence)}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
            >
              <option value="biweekly">Biweekly</option>
              <option value="monthly">Monthly</option>
              <option value="semimonthly">Semi-monthly</option>
            </select>
            <input
              type="number"
              min={1}
              max={12}
              value={count}
              onChange={(e) => setCount(Math.min(12, Math.max(1, Number(e.target.value))))}
              className="w-16 bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-zinc-200 text-center focus:outline-none focus:border-zinc-500"
            />
          </div>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={`flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-left focus:outline-none focus:border-zinc-500 ${
                date ? "text-zinc-200" : "text-zinc-600"
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
              {date ? format(date, "MMM d, yyyy") : seriesMode ? "Start date" : "Pick a date"}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={date} onSelect={setDate} />
          </PopoverContent>
        </Popover>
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
                next[i] = { ...alloc, category: e.target.value as CategoryKey };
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
        {/* Running total */}
        {(() => {
          const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
          const totalAllocated = allocations.reduce((s, a) => s + (Number(a.amount) || 0), 0);
          const remaining = totalIncome - totalAllocated;
          if (totalIncome === 0 && totalAllocated === 0) return null;
          return (
            <div className="flex justify-between border-t border-zinc-700/50 pt-2 mt-2">
              <span className="text-[10px] text-zinc-500">
                {fmtFull(totalAllocated)} of {fmtFull(totalIncome)} allocated
              </span>
              <span
                className={`text-xs font-bold ${
                  remaining === 0
                    ? "text-zinc-500"
                    : remaining > 0
                      ? "text-emerald-400"
                      : "text-rose-400"
                }`}
              >
                {remaining >= 0 ? "+" : ""}
                {fmtFull(remaining)}
              </span>
            </div>
          );
        })()}
      </div>

      {/* Todos (only for single paycheck) */}
      {!seriesMode && (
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
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-zinc-100 text-zinc-900 rounded-lg py-2.5 text-xs font-bold tracking-wider hover:bg-white transition-colors disabled:opacity-50"
      >
        {isPending ? "Creating..." : seriesMode ? `Generate ${count} Paychecks` : "Create Paycheck"}
      </button>
    </form>
  );
}
