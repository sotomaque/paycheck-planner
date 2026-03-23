import { SignedIn, SignedOut } from "@workspace/auth/client";
import { Suspense } from "react";
import { Landing } from "@/components/landing";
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
        <Landing />
      </SignedOut>

      <SignedIn>
        <Suspense fallback={<LoadingState />}>
          <PaycheckPlanner />
        </Suspense>
      </SignedIn>
    </div>
  );
}
