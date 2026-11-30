-- Every quest pays cash plus a small gem bonus. Cash rewards are raised by 10%
-- to keep quests worthwhile without adding a new faucet.

ALTER TABLE "quest_definition"
    ADD COLUMN IF NOT EXISTS "gem_reward" integer NOT NULL DEFAULT 0;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM "quest_definition" WHERE "gem_reward" > 0) THEN
        UPDATE "quest_definition"
        SET "reward_amount" = ROUND("reward_amount" * 1.10),
            "reward_label" = '$' || to_char(ROUND("reward_amount" * 1.10), 'FM999,999,999')
        WHERE "is_active" = true;

        UPDATE "quest_definition"
        SET "gem_reward" = CASE
            WHEN "period" = 'daily' THEN
                CASE "difficulty"
                    WHEN 'easy' THEN 1
                    WHEN 'medium' THEN 1
                    WHEN 'hard' THEN 2
                    WHEN 'extreme' THEN 2
                    ELSE 0
                END
            WHEN "period" = 'weekly' THEN
                CASE "difficulty"
                    WHEN 'easy' THEN 2
                    WHEN 'medium' THEN 3
                    WHEN 'hard' THEN 4
                    WHEN 'extreme' THEN 5
                    ELSE 0
                END
            WHEN "period" = 'monthly' THEN
                CASE "difficulty"
                    WHEN 'easy' THEN 4
                    WHEN 'medium' THEN 5
                    WHEN 'hard' THEN 7
                    WHEN 'extreme' THEN 10
                    ELSE 0
                END
            ELSE 0
        END;
    END IF;
END $$;
