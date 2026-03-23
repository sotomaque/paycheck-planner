"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Calendar } from "@workspace/ui/components/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@workspace/ui/components/popover";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { type CategoryKey, fmtFull } from "@/lib/format";
import { useTRPC } from "@/lib/trpc/client";

type IncomeInput = { id: number; label: string; amount: string };
type AllocationInput = {
  id: number;
  label: string;
  amount: string;
  category: CategoryKey;
  actualAmount: string;
};
type TodoInput = { id: number; label: string; done: boolean };

type PaycheckData = {
  id: string;
  label: string;
  date: string | Date;
  notes: string[];
  highlight: boolean;
  incomes: { label: string; amount: number }[];
  allocations: {
    label: string;
    amount: number;
    actualAmount: number | null;
    category: CategoryKey;
    parentId: string | null;
  }[];
  todos: { label: string; done: boolean }[];
};

export function EditPaycheckForm({
  paycheck,
  onClose,
}: {
  paycheck: PaycheckData;
  onClose: () => void;
}) {
  const nextId = useRef(1);
  const getId = () => nextId.current++;

  const [label, setLabel] = useState(paycheck.label);
  const [date, setDate] = useState<Date | undefined>(new Date(paycheck.date));
  const [highlight, setHighlight] = useState(paycheck.highlight);
  const [notes, setNotes] = useState(paycheck.notes[0] ?? "");
  const [incomes, setIncomes] = useState<IncomeInput[]>(
    paycheck.incomes.map((i) => ({ id: getId(), label: i.label, amount: String(i.amount) })),
  );
  const topAllocations = paycheck.allocations.filter((a) => !a.parentId);
  const [allocations, setAllocations] = useState<AllocationInput[]>(
    topAllocations.map((a) => ({
      id: getId(),
      label: a.label,
      amount: String(a.amount),
      category: a.category,
      actualAmount: a.actualAmount != null ? String(a.actualAmount) : "",
    })),
  );
  const [todos, setTodos] = useState<TodoInput[]>(
    paycheck.todos.map((t) => ({ id: getId(), label: t.label, done: t.done })),
  );
  const [newTodo, setNewTodo] = useState("");

  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const update = useMutation(
    trpc.paycheck.fullUpdate.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: trpc.paycheck.list.queryKey() });
        toast.success("Paycheck updated");
        onClose();
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const deleteMutation = useMutation(
    trpc.paycheck.delete.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: trpc.paycheck.list.queryKey() });
        toast.success("Paycheck deleted");
        onClose();
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return;
    update.mutate({
      id: paycheck.id,
      label,
      date,
      highlight,
      notes: notes.trim() ? [notes.trim()] : [],
      incomes: incomes
        .filter((i) => i.label && i.amount)
        .map((i) => ({ label: i.label, amount: Number(i.amount) })),
      allocations: allocations
        .filter((a) => a.label && a.amount)
        .map((a) => ({
          label: a.label,
          amount: Number(a.amount),
          category: a.category,
          actualAmount: a.actualAmount ? Number(a.actualAmount) : null,
        })),
      todos: todos.filter((t) => t.label).map((t) => ({ label: t.label, done: t.done })),
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      onClick={(e) => e.stopPropagation()}
      className="px-5 py-4 space-y-4 border-t border-zinc-700/50"
    >
      {/* Label, Date & Highlight */}
      <div className="grid grid-cols-2 gap-3">
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          required
          className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
        />
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={`flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-left focus:outline-none focus:border-zinc-500 ${
                date ? "text-zinc-200" : "text-zinc-600"
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
              {date ? format(date, "MMM d, yyyy") : "Pick a date"}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={date} onSelect={setDate} />
          </PopoverContent>
        </Popover>
      </div>

      <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
        <input
          type="checkbox"
          checked={highlight}
          onChange={(e) => setHighlight(e.target.checked)}
          className="rounded border-zinc-600"
        />
        Mark as current paycheck
      </label>

      {/* Notes */}
      <textarea
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 resize-none"
      />

      {/* Incomes */}
      <div className="space-y-2">
        <p className="text-[10px] text-zinc-500 tracking-widest uppercase">Income Sources</p>
        {incomes.map((inc, i) => (
          <div key={inc.id} className="flex gap-2">
            <input
              type="text"
              value={inc.label}
              onChange={(e) => {
                const next = [...incomes];
                next[i] = { ...inc, label: e.target.value };
                setIncomes(next);
              }}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
            />
            <input
              type="number"
              value={inc.amount}
              onChange={(e) => {
                const next = [...incomes];
                next[i] = { ...inc, amount: e.target.value };
                setIncomes(next);
              }}
              className="w-28 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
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
          <div key={alloc.id} className="space-y-1">
            <div className="flex gap-2">
              <input
                type="text"
                value={alloc.label}
                onChange={(e) => {
                  const next = [...allocations];
                  next[i] = { ...alloc, label: e.target.value };
                  setAllocations(next);
                }}
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
              />
              <input
                type="number"
                value={alloc.amount}
                onChange={(e) => {
                  const next = [...allocations];
                  next[i] = { ...alloc, amount: e.target.value };
                  setAllocations(next);
                }}
                placeholder="Planned"
                className="w-24 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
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
            <div className="flex items-center gap-2 ml-0">
              <span className="text-[10px] text-zinc-600 w-12">Actual:</span>
              <input
                type="number"
                placeholder="—"
                value={alloc.actualAmount}
                onChange={(e) => {
                  const next = [...allocations];
                  next[i] = { ...alloc, actualAmount: e.target.value };
                  setAllocations(next);
                }}
                className="w-24 bg-zinc-800/50 border border-zinc-700/50 rounded-lg px-3 py-1.5 text-xs text-zinc-300 placeholder:text-zinc-700 focus:outline-none focus:border-zinc-500"
              />
              {alloc.actualAmount && alloc.amount && (
                <span
                  className={`text-[10px] font-bold ${
                    Number(alloc.actualAmount) <= Number(alloc.amount)
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {Number(alloc.actualAmount) <= Number(alloc.amount) ? "" : "+"}
                  {fmtFull(Number(alloc.actualAmount) - Number(alloc.amount))}
                </span>
              )}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setAllocations([
              ...allocations,
              { id: getId(), label: "", amount: "", category: "FIXED", actualAmount: "" },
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

      {/* Todos */}
      <div className="space-y-2">
        <p className="text-[10px] text-zinc-500 tracking-widest uppercase">To-Dos</p>
        {todos.map((t, i) => (
          <div key={t.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={t.done}
              onChange={(e) => {
                const next = [...todos];
                next[i] = { ...t, done: e.target.checked };
                setTodos(next);
              }}
              className="rounded border-zinc-600"
            />
            <input
              type="text"
              value={t.label}
              onChange={(e) => {
                const next = [...todos];
                next[i] = { ...t, label: e.target.value };
                setTodos(next);
              }}
              className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
            />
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
                setTodos([...todos, { id: getId(), label: newTodo.trim(), done: false }]);
                setNewTodo("");
              }
            }}
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={update.isPending}
          className="flex-1 bg-zinc-100 text-zinc-900 rounded-lg py-2.5 text-xs font-bold tracking-wider hover:bg-white transition-colors disabled:opacity-50"
        >
          {update.isPending ? "Saving..." : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          Cancel
        </button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              className="px-4 py-2.5 text-xs text-rose-400 hover:text-rose-300 transition-colors"
            >
              Delete
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="bg-zinc-900 border-zinc-700">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete paycheck</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the &ldquo;{paycheck.label}&rdquo; paycheck and all its
                allocations, incomes, and todos.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-zinc-100">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteMutation.mutate({ id: paycheck.id })}
                className="bg-rose-600 text-white hover:bg-rose-500"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </form>
  );
}
