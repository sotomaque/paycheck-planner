-- Add actualAmount to Allocation for tracking actual vs planned spending
ALTER TABLE "Allocation" ADD COLUMN IF NOT EXISTS "actualAmount" INTEGER;
