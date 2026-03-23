export function fmt(n: number) {
  return n >= 1000 ? `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : `$${n}`;
}

export function fmtFull(n: number) {
  return `$${n.toLocaleString()}`;
}

export function fmtVariance(n: number) {
  const prefix = n > 0 ? "+" : "";
  return `${prefix}${fmtFull(n)}`;
}

export const categoryColors = {
  FIXED: { bg: "bg-amber-900/30", text: "text-amber-400", dot: "bg-amber-400", label: "Fixed" },
  SAVINGS: {
    bg: "bg-emerald-900/30",
    text: "text-emerald-400",
    dot: "bg-emerald-400",
    label: "Savings",
  },
  TRANSFER: { bg: "bg-sky-900/30", text: "text-sky-400", dot: "bg-sky-400", label: "Transfer" },
  DEBT: { bg: "bg-rose-900/30", text: "text-rose-400", dot: "bg-rose-400", label: "Debt" },
} as const;

export type CategoryKey = keyof typeof categoryColors;
