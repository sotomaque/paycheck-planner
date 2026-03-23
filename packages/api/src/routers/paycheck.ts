import { db } from "@workspace/db";
import { addDays, addMonths, format } from "date-fns";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

function generateDates(start: Date, cadence: string, count: number): Date[] {
  const dates = [start];
  for (let i = 1; i < count; i++) {
    const prev = dates[i - 1]!;
    if (cadence === "biweekly") {
      dates.push(addDays(prev, 14));
    } else if (cadence === "monthly") {
      dates.push(addMonths(prev, 1));
    } else {
      // semimonthly: 1st ↔ 15th
      if (prev.getDate() <= 14) {
        dates.push(new Date(prev.getFullYear(), prev.getMonth(), 15));
      } else {
        dates.push(new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
      }
    }
  }
  return dates;
}

export const paycheckRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    return db.paycheck.findMany({
      where: { userId: ctx.userId },
      include: {
        incomes: { orderBy: { sortOrder: "asc" } },
        allocations: {
          orderBy: { sortOrder: "asc" },
          include: { children: { orderBy: { sortOrder: "asc" } } },
        },
        todos: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: { date: "asc" },
    });
  }),

  getById: protectedProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
    return db.paycheck.findFirst({
      where: { id: input.id, userId: ctx.userId },
      include: {
        incomes: { orderBy: { sortOrder: "asc" } },
        allocations: {
          orderBy: { sortOrder: "asc" },
          include: { children: { orderBy: { sortOrder: "asc" } } },
        },
        todos: { orderBy: { sortOrder: "asc" } },
      },
    });
  }),

  create: protectedProcedure
    .input(
      z.object({
        label: z.string().min(1),
        date: z.coerce.date(),
        notes: z.array(z.string()).default([]),
        highlight: z.boolean().default(false),
        incomes: z.array(
          z.object({
            label: z.string().min(1),
            amount: z.number().int().positive(),
          }),
        ),
        allocations: z.array(
          z.object({
            label: z.string().min(1),
            amount: z.number().int().positive(),
            category: z.enum(["FIXED", "SAVINGS", "TRANSFER", "DEBT"]),
            children: z
              .array(
                z.object({
                  label: z.string().min(1),
                  amount: z.number().int().positive(),
                }),
              )
              .default([]),
          }),
        ),
        todos: z.array(z.string()).default([]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return db.paycheck.create({
        data: {
          userId: ctx.userId,
          label: input.label,
          date: input.date,
          notes: input.notes,
          highlight: input.highlight,
          incomes: {
            create: input.incomes.map((inc, i) => ({
              label: inc.label,
              amount: inc.amount,
              sortOrder: i,
            })),
          },
          allocations: {
            create: input.allocations.map((alloc, i) => ({
              label: alloc.label,
              amount: alloc.amount,
              category: alloc.category,
              sortOrder: i,
              children: alloc.children.length
                ? {
                    create: alloc.children.map((child, ci) => ({
                      label: child.label,
                      amount: child.amount,
                      category: alloc.category,
                      sortOrder: ci,
                      paycheckId: "", // Will be set by Prisma via parent
                    })),
                  }
                : undefined,
            })),
          },
          todos: {
            create: input.todos.map((label, i) => ({
              label,
              sortOrder: i,
            })),
          },
        },
        include: {
          incomes: true,
          allocations: true,
          todos: true,
        },
      });
    }),

  batchCreate: protectedProcedure
    .input(
      z.object({
        startDate: z.coerce.date(),
        cadence: z.enum(["biweekly", "monthly", "semimonthly"]),
        count: z.number().int().min(1).max(12).default(6),
        incomes: z.array(
          z.object({
            label: z.string().min(1),
            amount: z.number().int().positive(),
          }),
        ),
        allocations: z.array(
          z.object({
            label: z.string().min(1),
            amount: z.number().int().positive(),
            category: z.enum(["FIXED", "SAVINGS", "TRANSFER", "DEBT"]),
          }),
        ),
        todos: z.array(z.string()).default([]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const dates = generateDates(input.startDate, input.cadence, input.count);

      return db.$transaction(
        dates.map((date, idx) =>
          db.paycheck.create({
            data: {
              userId: ctx.userId,
              label: format(date, "MMM d").toUpperCase(),
              date,
              highlight: idx === 0,
              sortOrder: idx,
              incomes: {
                create: input.incomes.map((inc, i) => ({
                  label: inc.label,
                  amount: inc.amount,
                  sortOrder: i,
                })),
              },
              allocations: {
                create: input.allocations.map((alloc, i) => ({
                  label: alloc.label,
                  amount: alloc.amount,
                  category: alloc.category,
                  sortOrder: i,
                })),
              },
              todos: {
                create: input.todos.map((label, i) => ({
                  label,
                  sortOrder: i,
                })),
              },
            },
          }),
        ),
      );
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        label: z.string().min(1).optional(),
        date: z.coerce.date().optional(),
        notes: z.array(z.string()).optional(),
        highlight: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      return db.paycheck.update({
        where: { id, userId: ctx.userId },
        data,
      });
    }),

  fullUpdate: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        label: z.string().min(1),
        date: z.coerce.date(),
        notes: z.array(z.string()).default([]),
        highlight: z.boolean().default(false),
        incomes: z.array(
          z.object({
            label: z.string().min(1),
            amount: z.number().int().positive(),
          }),
        ),
        allocations: z.array(
          z.object({
            label: z.string().min(1),
            amount: z.number().int().positive(),
            category: z.enum(["FIXED", "SAVINGS", "TRANSFER", "DEBT"]),
            actualAmount: z.number().int().nonnegative().nullable().optional(),
          }),
        ),
        todos: z.array(
          z.object({
            label: z.string().min(1),
            done: z.boolean().default(false),
          }),
        ),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, incomes, allocations, todos, ...data } = input;

      return db.$transaction(async (tx) => {
        // Verify ownership
        await tx.paycheck.findFirstOrThrow({ where: { id, userId: ctx.userId } });

        // Delete existing children
        await tx.incomeSource.deleteMany({ where: { paycheckId: id } });
        await tx.allocation.deleteMany({ where: { paycheckId: id } });
        await tx.todo.deleteMany({ where: { paycheckId: id } });

        // Update paycheck and recreate children
        return tx.paycheck.update({
          where: { id, userId: ctx.userId },
          data: {
            ...data,
            incomes: {
              create: incomes.map((inc, i) => ({ ...inc, sortOrder: i })),
            },
            allocations: {
              create: allocations.map((alloc, i) => ({ ...alloc, sortOrder: i })),
            },
            todos: {
              create: todos.map((todo, i) => ({ ...todo, sortOrder: i })),
            },
          },
          include: {
            incomes: { orderBy: { sortOrder: "asc" } },
            allocations: {
              orderBy: { sortOrder: "asc" },
              include: { children: { orderBy: { sortOrder: "asc" } } },
            },
            todos: { orderBy: { sortOrder: "asc" } },
          },
        });
      });
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return db.paycheck.delete({
        where: { id: input.id, userId: ctx.userId },
      });
    }),

  duplicate: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        date: z.coerce.date(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const source = await db.paycheck.findFirstOrThrow({
        where: { id: input.id, userId: ctx.userId },
        include: {
          incomes: { orderBy: { sortOrder: "asc" } },
          allocations: {
            where: { parentId: null },
            orderBy: { sortOrder: "asc" },
          },
          todos: { orderBy: { sortOrder: "asc" } },
        },
      });

      return db.paycheck.create({
        data: {
          userId: ctx.userId,
          label: format(input.date, "MMM d").toUpperCase(),
          date: input.date,
          notes: [],
          highlight: false,
          incomes: {
            create: source.incomes.map((inc, i) => ({
              label: inc.label,
              amount: inc.amount,
              sortOrder: i,
            })),
          },
          allocations: {
            create: source.allocations.map((alloc, i) => ({
              label: alloc.label,
              amount: alloc.amount,
              category: alloc.category,
              sortOrder: i,
            })),
          },
          todos: {
            create: source.todos.map((t, i) => ({
              label: t.label,
              done: false,
              sortOrder: i,
            })),
          },
        },
        include: {
          incomes: true,
          allocations: true,
          todos: true,
        },
      });
    }),

  // ── Allocation sub-operations ──────────────────────────────

  addAllocation: protectedProcedure
    .input(
      z.object({
        paycheckId: z.string(),
        label: z.string().min(1),
        amount: z.number().int().positive(),
        category: z.enum(["FIXED", "SAVINGS", "TRANSFER", "DEBT"]),
        parentId: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Verify ownership
      await db.paycheck.findFirstOrThrow({
        where: { id: input.paycheckId, userId: ctx.userId },
      });
      return db.allocation.create({ data: input });
    }),

  updateAllocation: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        label: z.string().min(1).optional(),
        amount: z.number().int().positive().optional(),
        category: z.enum(["FIXED", "SAVINGS", "TRANSFER", "DEBT"]).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const alloc = await db.allocation.findFirstOrThrow({
        where: { id },
        include: { paycheck: { select: { userId: true } } },
      });
      if (alloc.paycheck.userId !== ctx.userId) {
        throw new Error("Not authorized");
      }
      return db.allocation.update({ where: { id }, data });
    }),

  deleteAllocation: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const alloc = await db.allocation.findFirstOrThrow({
        where: { id: input.id },
        include: { paycheck: { select: { userId: true } } },
      });
      if (alloc.paycheck.userId !== ctx.userId) {
        throw new Error("Not authorized");
      }
      return db.allocation.delete({ where: { id: input.id } });
    }),

  setActualAmount: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        actualAmount: z.number().int().nonnegative().nullable(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const alloc = await db.allocation.findFirstOrThrow({
        where: { id: input.id },
        include: { paycheck: { select: { userId: true } } },
      });
      if (alloc.paycheck.userId !== ctx.userId) {
        throw new Error("Not authorized");
      }
      return db.allocation.update({
        where: { id: input.id },
        data: { actualAmount: input.actualAmount },
      });
    }),

  // ── Income sub-operations ──────────────────────────────────

  addIncome: protectedProcedure
    .input(
      z.object({
        paycheckId: z.string(),
        label: z.string().min(1),
        amount: z.number().int().positive(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await db.paycheck.findFirstOrThrow({
        where: { id: input.paycheckId, userId: ctx.userId },
      });
      return db.incomeSource.create({ data: input });
    }),

  // ── Todo sub-operations ────────────────────────────────────

  toggleTodo: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const todo = await db.todo.findFirstOrThrow({
        where: { id: input.id },
        include: { paycheck: { select: { userId: true } } },
      });
      if (todo.paycheck.userId !== ctx.userId) {
        throw new Error("Not authorized");
      }
      return db.todo.update({
        where: { id: input.id },
        data: { done: !todo.done },
      });
    }),

  addTodo: protectedProcedure
    .input(
      z.object({
        paycheckId: z.string(),
        label: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await db.paycheck.findFirstOrThrow({
        where: { id: input.paycheckId, userId: ctx.userId },
      });
      return db.todo.create({ data: input });
    }),

  deleteTodo: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const todo = await db.todo.findFirstOrThrow({
        where: { id: input.id },
        include: { paycheck: { select: { userId: true } } },
      });
      if (todo.paycheck.userId !== ctx.userId) {
        throw new Error("Not authorized");
      }
      return db.todo.delete({ where: { id: input.id } });
    }),
});
