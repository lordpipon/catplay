-- Players can make promo codes that pay out of their own cash or coins.

ALTER TYPE "promo_reward_type" ADD VALUE IF NOT EXISTS 'COIN';

ALTER TABLE "promo_code"
    ADD COLUMN IF NOT EXISTS "funded_by_creator" boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "coin_id" integer REFERENCES "coin"("id") ON DELETE SET NULL;

ALTER TABLE "transaction"
    ADD COLUMN IF NOT EXISTS "via_promo" boolean NOT NULL DEFAULT false;
