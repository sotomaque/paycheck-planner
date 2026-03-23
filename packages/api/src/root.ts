import { paycheckRouter } from "./routers/paycheck";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  paycheck: paycheckRouter,
});

export type AppRouter = typeof appRouter;
