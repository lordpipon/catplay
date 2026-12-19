-- Double all quest rewards (cash and gems) for all periods and difficulties

UPDATE "quest_definition"
SET "reward_amount" = ROUND("reward_amount" * 2),
    "reward_label" = '$' || to_char(ROUND("reward_amount" * 2), 'FM999,999,999')
WHERE "is_active" = true;

UPDATE "quest_definition"
SET "gem_reward" = "gem_reward" * 2
WHERE "is_active" = true;