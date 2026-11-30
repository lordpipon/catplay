-- Battlepass refresh: remove the old season copy, bump premium gems slightly,
-- and seed the new Quests catalog.

UPDATE "battlepass_season"
SET "name" = 'Battlepass',
    "description" = NULL
WHERE "id" = (SELECT "id" FROM "battlepass_season" ORDER BY "id" DESC LIMIT 1);

UPDATE "battlepass_tier"
SET "reward_amount" = GREATEST(CEIL("reward_amount"::numeric * 1.2), FLOOR("reward_amount") + 1),
    "reward_label" = GREATEST(CEIL("reward_amount"::numeric * 1.2), FLOOR("reward_amount") + 1)::text
        || ' Gems + $'
        || to_char(GREATEST(CEIL("reward_amount"::numeric * 1.2), FLOOR("reward_amount") + 1) * 25, 'FM999,999,999')
WHERE "season_id" = (SELECT "id" FROM "battlepass_season" ORDER BY "id" DESC LIMIT 1)
  AND "tier" = 'premium'
  AND "reward_type" = 'gems';

CREATE TABLE IF NOT EXISTS "quest_definition" (
    "id" serial PRIMARY KEY,
    "period" varchar(10) NOT NULL,
    "difficulty" varchar(10) NOT NULL,
    "title" varchar(100) NOT NULL,
    "task_description" varchar(200) NOT NULL,
    "task_type" varchar(50) NOT NULL,
    "task_target" integer NOT NULL DEFAULT 1,
    "reward_type" varchar(20) NOT NULL DEFAULT 'cash',
    "reward_amount" numeric(30, 8) NOT NULL DEFAULT '0',
    "reward_label" varchar(100),
    "sort_order" integer NOT NULL DEFAULT 0,
    "is_active" boolean NOT NULL DEFAULT true,
    CONSTRAINT "quest_definition_period_difficulty_sort_unique"
        UNIQUE ("period", "difficulty", "sort_order")
);

CREATE TABLE IF NOT EXISTS "quest_progress" (
    "id" serial PRIMARY KEY,
    "user_id" integer NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
    "quest_id" integer NOT NULL REFERENCES "quest_definition"("id") ON DELETE CASCADE,
    "period_key" varchar(24) NOT NULL,
    "baselines" text NOT NULL DEFAULT '{}',
    "claimed" boolean NOT NULL DEFAULT false,
    "claimed_at" timestamp with time zone,
    "created_at" timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT "quest_progress_user_quest_period_unique"
        UNIQUE ("user_id", "quest_id", "period_key")
);

CREATE INDEX IF NOT EXISTS "quest_progress_user_id_idx" ON "quest_progress" ("user_id");
CREATE INDEX IF NOT EXISTS "quest_progress_period_key_idx" ON "quest_progress" ("period_key");

INSERT INTO "quest_definition"
    ("period", "difficulty", "title", "task_description", "task_type", "task_target", "reward_type", "reward_amount", "reward_label", "sort_order")
VALUES
    -- Daily / Easy
    ('daily','easy','Warm Up','Make 2 trades','trades',2,'cash',250,'$250',1),
    ('daily','easy','First Rounds','Play 2 arcade games','arcade_games',2,'cash',250,'$250',2),
    ('daily','easy','Try Your Luck','Buy 1 lottery ticket','lottery_tickets',1,'cash',200,'$200',3),
    -- Daily / Medium
    ('daily','medium','Quick Trader','Make 5 trades','trades',5,'cash',600,'$600',1),
    ('daily','medium','Arcade Regular','Play 5 arcade games','arcade_games',5,'cash',600,'$600',2),
    ('daily','medium','Fresh Picks','Trade 2 different coins','unique_coins',2,'cash',700,'$700',3),
    -- Daily / Hard
    ('daily','hard','Busy Trader','Make 12 trades','trades',12,'cash',1200,'$1,200',1),
    ('daily','hard','Arcade Streak','Play 12 arcade games','arcade_games',12,'cash',1200,'$1,200',2),
    ('daily','hard','Volume Starter','Trade $25,000 total volume','volume_traded',25000,'cash',1500,'$1,500',3),
    -- Daily / Extreme
    ('daily','extreme','Full Send Trades','Make 25 trades','trades',25,'cash',2500,'$2,500',1),
    ('daily','extreme','Full Send Games','Play 25 arcade games','arcade_games',25,'cash',2500,'$2,500',2),
    ('daily','extreme','Prediction Bug','Place 3 prediction bets','predictions',3,'cash',2500,'$2,500',3),
    -- Weekly / Easy
    ('weekly','easy','Week Warm Up','Make 10 trades','trades',10,'cash',1000,'$1,000',1),
    ('weekly','easy','Weekend Rounds','Play 10 arcade games','arcade_games',10,'cash',1000,'$1,000',2),
    ('weekly','easy','Ticket Collector','Buy 4 lottery tickets','lottery_tickets',4,'cash',900,'$900',3),
    -- Weekly / Medium
    ('weekly','medium','Steady Trader','Make 30 trades','trades',30,'cash',3000,'$3,000',1),
    ('weekly','medium','Steady Player','Play 30 arcade games','arcade_games',30,'cash',3000,'$3,000',2),
    ('weekly','medium','Diversifier','Trade 5 different coins','unique_coins',5,'cash',3500,'$3,500',3),
    -- Weekly / Hard
    ('weekly','hard','Market Grinder','Make 75 trades','trades',75,'cash',7000,'$7,000',1),
    ('weekly','hard','Arcade Mariner','Play 75 arcade games','arcade_games',75,'cash',7000,'$7,000',2),
    ('weekly','hard','Volume Builder','Trade $150,000 total volume','volume_traded',150000,'cash',8000,'$8,000',3),
    -- Weekly / Extreme
    ('weekly','extreme','Trade Machine','Make 150 trades','trades',150,'cash',14000,'$14,000',1),
    ('weekly','extreme','Arcade Machine','Play 150 arcade games','arcade_games',150,'cash',14000,'$14,000',2),
    ('weekly','extreme','Oracle','Place 15 prediction bets','predictions',15,'cash',15000,'$15,000',3),
    -- Monthly / Easy
    ('monthly','easy','Month Warm Up','Make 40 trades','trades',40,'cash',4000,'$4,000',1),
    ('monthly','easy','Monthly Rounds','Play 40 arcade games','arcade_games',40,'cash',4000,'$4,000',2),
    ('monthly','easy','Monthly Tickets','Buy 12 lottery tickets','lottery_tickets',12,'cash',3500,'$3,500',3),
    -- Monthly / Medium
    ('monthly','medium','Monthly Trader','Make 125 trades','trades',125,'cash',12000,'$12,000',1),
    ('monthly','medium','Monthly Player','Play 125 arcade games','arcade_games',125,'cash',12000,'$12,000',2),
    ('monthly','medium','Collector','Trade 12 different coins','unique_coins',12,'cash',14000,'$14,000',3),
    -- Monthly / Hard
    ('monthly','hard','Market Runner','Make 350 trades','trades',350,'cash',32000,'$32,000',1),
    ('monthly','hard','Arcade Runner','Play 350 arcade games','arcade_games',350,'cash',32000,'$32,000',2),
    ('monthly','hard','Volume Runner','Trade $750,000 total volume','volume_traded',750000,'cash',36000,'$36,000',3),
    -- Monthly / Extreme
    ('monthly','extreme','Legendary Trader','Make 800 trades','trades',800,'cash',70000,'$70,000',1),
    ('monthly','extreme','Legendary Player','Play 800 arcade games','arcade_games',800,'cash',70000,'$70,000',2),
    ('monthly','extreme','Legendary Oracle','Place 60 prediction bets','predictions',60,'cash',75000,'$75,000',3)
ON CONFLICT ("period", "difficulty", "sort_order") DO NOTHING;
