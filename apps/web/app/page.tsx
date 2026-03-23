import { SignedIn, SignedOut, SignInButton } from "@workspace/auth/client";
import { Suspense } from "react";
import { PaycheckPlanner } from "@/components/paycheck-planner";

function LoadingState() {
  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-8">
        <h1 className="text-xs tracking-[0.3em] text-zinc-500 uppercase">Paycheck Planner</h1>
        <div className="h-px bg-zinc-800 mt-2" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-zinc-700/60 bg-zinc-900/60 p-5">
            <div className="h-4 bg-zinc-800 rounded w-1/3 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6">
      <SignedOut>
        <div className="max-w-lg mx-auto text-center py-20">
          <h1 className="text-xs tracking-[0.3em] text-zinc-500 uppercase mb-8">
            Paycheck Planner
          </h1>
          <p className="text-sm text-zinc-400 mb-6">
            Plan and allocate your paychecks. Sign in to get started.
          </p>
          <SignInButton>
            <button
              type="button"
              className="bg-zinc-100 text-zinc-900 rounded-lg px-6 py-2.5 text-xs font-bold tracking-wider hover:bg-white transition-colors"
            >
              Sign In
            </button>
          </SignInButton>
        </div>
      </SignedOut>

      <SignedIn>
        <Suspense fallback={<LoadingState />}>
          <PaycheckPlanner />
        </Suspense>
      </SignedIn>
    </div>
  );
}
