-- Increase quest gem rewards (4x) and add profile country/gender fields.

ALTER TABLE "user"
	ADD COLUMN IF NOT EXISTS "country" varchar(2),
	ADD COLUMN IF NOT EXISTS "gender" varchar(30);

-- 4x gem rewards. Guard: only apply when rewards are still in the original 1-10 range.
UPDATE "quest_definition"
SET "gem_reward" = "gem_reward" * 4
WHERE "gem_reward" > 0 AND "gem_reward" <= 10;
