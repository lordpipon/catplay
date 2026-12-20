-- Double all quest rewards (cash and gems) for all periods and difficulties

-- Match only the original 0046 catalog so reruns cannot multiply payouts.
UPDATE quest_definition q
SET reward_amount = reward_amount * 2,
    reward_label = '$' || to_char(reward_amount * 2, 'FM999,999,999'),
    gem_reward = gem_reward * 2
FROM (VALUES
    ('daily','easy',ARRAY[275,275,220],4),
    ('daily','medium',ARRAY[660,660,770],4),
    ('daily','hard',ARRAY[1320,1320,1650],8),
    ('daily','extreme',ARRAY[2750,2750,2750],8),
    ('weekly','easy',ARRAY[1100,1100,990],8),
    ('weekly','medium',ARRAY[3300,3300,3850],12),
    ('weekly','hard',ARRAY[7700,7700,8800],16),
    ('weekly','extreme',ARRAY[15400,15400,16500],20),
    ('monthly','easy',ARRAY[4400,4400,3850],16),
    ('monthly','medium',ARRAY[13200,13200,15400],20),
    ('monthly','hard',ARRAY[35200,35200,39600],28),
    ('monthly','extreme',ARRAY[77000,77000,82500],40)
) AS old(p,d,cash,gems)
WHERE q.is_active AND q.period = old.p AND q.difficulty = old.d
  AND q.reward_amount = old.cash[q.sort_order] AND q.gem_reward = old.gems;
