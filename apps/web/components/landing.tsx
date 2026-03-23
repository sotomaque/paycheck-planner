import { SignInButton } from "@workspace/auth/client";
import { Calendar, DollarSign, PieChart, TrendingUp } from "lucide-react";
import { categoryColors, fmt } from "@/lib/format";

const features = [
  {
    icon: Calendar,
    title: "Plan your paychecks",
    description:
      "Set up recurring paychecks with biweekly, monthly, or semi-monthly cadence. Generate up to 12 at once.",
  },
  {
    icon: DollarSign,
    title: "Allocate with precision",
    description:
      "Assign every dollar to fixed expenses, savings, transfers, or debt. See your unallocated balance in real time.",
  },
  {
    icon: TrendingUp,
    title: "Track actuals",
    description:
      "Enter what you actually spent after each paycheck. See variance per allocation — green if under budget, red if over.",
  },
  {
    icon: PieChart,
    title: "Analyze trends",
    description:
      "Sidebar shows aggregate totals by category over 1, 3, or 6 months. Know exactly where your money goes.",
  },
];

const mockAllocations = [
  { label: "Mortgage", amount: 5000, category: "FIXED" as const },
  { label: "Savings", amount: 3000, category: "SAVINGS" as const },
  { label: "Helen", amount: 3000, category: "TRANSFER" as const },
  { label: "CC", amount: 1000, category: "DEBT" as const },
];

export function Landing() {
  return (
    <div className="max-w-2xl mx-auto py-16 px-4">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-xs tracking-[0.3em] text-zinc-500 uppercase mb-4">Paycheck Planner</h1>
        <p className="text-2xl font-bold text-zinc-100 mb-3">Know where every dollar goes</p>
        <p className="text-sm text-zinc-400 max-w-md mx-auto mb-8">
          Plan your paychecks, allocate by category, track actual spending, and analyze trends over
          time.
        </p>
        <SignInButton>
          <button
            type="button"
            className="bg-zinc-100 text-zinc-900 rounded-lg px-8 py-3 text-xs font-bold tracking-wider hover:bg-white transition-colors"
          >
            Get Started
          </button>
        </SignInButton>
      </div>

      {/* Preview card */}
      <div className="rounded-xl border border-zinc-700/60 bg-zinc-900/60 mb-16">
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-zinc-700/50">
          <div className="flex items-center gap-3">
            <span className="text-[10px] bg-zinc-100 text-zinc-900 px-1.5 py-0.5 rounded font-bold tracking-wider">
              NOW
            </span>
            <span className="text-sm font-bold text-zinc-100 tracking-widest">APR 1</span>
          </div>
          <span className="text-lg font-bold text-zinc-100">{fmt(12000)}</span>
        </div>
        <div className="px-5 py-4 space-y-2">
          {mockAllocations.map((a) => {
            const c = categoryColors[a.category];
            return (
              <div
                key={a.label}
                className={`flex items-center justify-between rounded-lg px-3 py-2 ${c.bg}`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
                  <span className={`text-xs ${c.text}`}>{a.label}</span>
                </div>
                <span className={`text-xs font-bold ${c.text}`}>{fmt(a.amount)}</span>
              </div>
            );
          })}
          <div className="flex justify-between border-t border-zinc-700/50 pt-3 mt-3">
            <span className="text-xs text-zinc-500">Unallocated</span>
            <span className="text-xs font-bold text-zinc-500">$0</span>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-16">
        {features.map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3"
          >
            <f.icon className="w-5 h-5 text-zinc-500" />
            <h3 className="text-sm font-bold text-zinc-200">{f.title}</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">{f.description}</p>
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="text-center">
        <SignInButton>
          <button
            type="button"
            className="bg-zinc-100 text-zinc-900 rounded-lg px-8 py-3 text-xs font-bold tracking-wider hover:bg-white transition-colors"
          >
            Sign In
          </button>
        </SignInButton>
        <p className="text-[10px] text-zinc-700 mt-4">Free to use. Built with Next.js + tRPC.</p>
      </div>
    </div>
  );
}
