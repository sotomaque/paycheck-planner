import { initTRPC, TRPCError } from "@trpc/server";
import { getServerSession } from "@workspace/auth/server";
import { db } from "@workspace/db";
import { ZodError } from "zod";

// ── Context ──────────────────────────────────────────────────

export const createTRPCContext = async () => {
  const { userId: clerkId } = await getServerSession();

  // Resolve clerkId → internal User
  let userId: string | null = null;
  if (clerkId) {
    const user = await db.user.findUnique({ where: { clerkId } });
    userId = user?.id ?? null;
  }

  return { clerkId, userId };
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createCallerFactory = t.createCallerFactory;
export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

// ── Auth Middleware ───────────────────────────────────────────

const enforceUserIsAuthed = t.middleware(async ({ ctx, next }) => {
  if (!ctx.clerkId) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  // Auto-provision user on first authenticated request
  let userId = ctx.userId;
  if (!userId) {
    const user = await db.user.create({
      data: { clerkId: ctx.clerkId },
    });
    userId = user.id;
  }

  return next({ ctx: { clerkId: ctx.clerkId, userId } });
});

export const protectedProcedure = t.procedure.use(enforceUserIsAuthed);
