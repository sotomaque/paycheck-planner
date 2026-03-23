-- Initial schema: User, Paycheck, IncomeSource, Allocation, Todo

-- Enum
DO $$ BEGIN
  CREATE TYPE "AllocationCategory" AS ENUM ('FIXED', 'SAVINGS', 'TRANSFER', 'DEBT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- User
CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT NOT NULL,
  "clerkId" TEXT NOT NULL,
  "email" TEXT,
  "name" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "User_clerkId_key" ON "User"("clerkId");

-- Paycheck
CREATE TABLE IF NOT EXISTS "Paycheck" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "notes" TEXT[],
  "highlight" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Paycheck_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Paycheck_userId_idx" ON "Paycheck"("userId");

-- IncomeSource
CREATE TABLE IF NOT EXISTS "IncomeSource" (
  "id" TEXT NOT NULL,
  "paycheckId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "IncomeSource_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "IncomeSource_paycheckId_idx" ON "IncomeSource"("paycheckId");

-- Allocation
CREATE TABLE IF NOT EXISTS "Allocation" (
  "id" TEXT NOT NULL,
  "paycheckId" TEXT NOT NULL,
  "parentId" TEXT,
  "label" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "category" "AllocationCategory" NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Allocation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Allocation_paycheckId_idx" ON "Allocation"("paycheckId");
CREATE INDEX IF NOT EXISTS "Allocation_parentId_idx" ON "Allocation"("parentId");

-- Todo
CREATE TABLE IF NOT EXISTS "Todo" (
  "id" TEXT NOT NULL,
  "paycheckId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "done" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Todo_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Todo_paycheckId_idx" ON "Todo"("paycheckId");

-- Foreign keys (idempotent via DO blocks)
DO $$ BEGIN
  ALTER TABLE "Paycheck" ADD CONSTRAINT "Paycheck_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "IncomeSource" ADD CONSTRAINT "IncomeSource_paycheckId_fkey"
    FOREIGN KEY ("paycheckId") REFERENCES "Paycheck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_paycheckId_fkey"
    FOREIGN KEY ("paycheckId") REFERENCES "Paycheck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_parentId_fkey"
    FOREIGN KEY ("parentId") REFERENCES "Allocation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "Todo" ADD CONSTRAINT "Todo_paycheckId_fkey"
    FOREIGN KEY ("paycheckId") REFERENCES "Paycheck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
