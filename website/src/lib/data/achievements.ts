import type { CrateTierId } from './shop-catalog';

export type AchievementDifficulty = 'easy' | 'medium' | 'hard' | 'legendary';

export type AchievementCategory =
	| 'trading'
	| 'wealth'
	| 'creation'
	| 'arcade'
	| 'streaks'
	| 'prestige'
	| 'hopium'
	| 'social'
	| 'shop'
	| 'special'
	| 'season';

export type AchievementStat =
	| 'trades'
	| 'holdings'
	| 'dedication'
	| 'volume'
	| 'netWorth'
	| 'coinsCreated'
	| 'arcadeGames'
	| 'arcadeWagered'
	| 'arcadeStreak'
	| 'arcadeLosses'
	| 'arcadeWins'
	| 'rewardsClaimed'
	| 'loginStreak'
	| 'prestige'
	| 'betsPlaced'
	| 'questionsAsked'
	| 'betsWon'
	| 'bioWritten'
	| 'friends'
	| 'followers'
	| 'comments'
	| 'recipients'
	| 'sent'
	| 'senders'
	| 'cratesOpened'
	| 'colors'
	| 'accountDays'
	| 'seasons'
	| 'seasonWins';

export interface AchievementDef {
	id: string;
	name: string;
	description: string;
	icon: string;
	difficulty: AchievementDifficulty;
	cashReward: number;
	gemReward: number;
	category: AchievementCategory;
	// Replaces the cash and gem reward; opened when the achievement is claimed
	crateReward?: CrateTierId;
	// Unlocks once this figure reaches targetValue; without one, an event unlocks it
	stat?: AchievementStat;
	targetValue?: number;
}

export const DIFFICULTY_LABEL: Record<AchievementDifficulty, string> = {
	easy: 'Easy',
	medium: 'Medium',
	hard: 'Hard',
	legendary: 'Legendary'
};

export const CATEGORY_LABEL: Record<AchievementCategory, string> = {
	trading: 'Trading',
	wealth: 'Wealth',
	creation: 'Coins',
	arcade: 'Arcade',
	streaks: 'Streaks',
	prestige: 'Prestige',
	hopium: 'Hopium',
	social: 'Social',
	shop: 'Shop',
	special: 'Special',
	season: 'Seasons'
};

export const ACHIEVEMENTS: AchievementDef[] = [
	{
		id: 'first_buy',
		name: 'First Buy',
		description: 'Buy a coin',
		icon: 'green_coin.png',
		difficulty: 'easy',
		category: 'trading',
		cashReward: 1000,
		gemReward: 5
	},
	{
		id: 'first_sell',
		name: 'Paper Hands',
		description: 'Sell a coin',
		icon: 'red_cash.png',
		difficulty: 'easy',
		category: 'trading',
		cashReward: 1000,
		gemReward: 5
	},
	{
		id: 'trades_50',
		name: 'Market Regular',
		description: 'Complete 50 trades',
		icon: 'bronze_medal.png',
		difficulty: 'medium',
		category: 'trading',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'trades',
		targetValue: 50
	},
	{
		id: 'trades_500',
		name: 'Trading Machine',
		description: 'Complete 500 trades',
		icon: 'silver_medal.png',
		difficulty: 'hard',
		category: 'trading',
		cashReward: 15000,
		gemReward: 50,
		stat: 'trades',
		targetValue: 500
	},
	{
		id: 'trades_5000',
		name: 'Wolf of Wall Street',
		description: 'Complete 5,000 trades',
		icon: 'golden_medal.png',
		difficulty: 'legendary',
		category: 'trading',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'legendary',
		stat: 'trades',
		targetValue: 5000
	},
	{
		id: 'dip_buyer',
		name: 'Dip Buyer',
		description: 'Buy a coin that fell 50% or more in 24 hours',
		icon: 'shovel.png',
		difficulty: 'medium',
		category: 'trading',
		cashReward: 5000,
		gemReward: 15
	},
	{
		id: 'yolo',
		name: 'YOLO',
		description: 'Make one trade worth $50,000',
		icon: 'bomb.png',
		difficulty: 'hard',
		category: 'trading',
		cashReward: 10000,
		gemReward: 50
	},
	{
		id: 'whale_trade',
		name: 'Whale Trade',
		description: 'Make one trade worth $100,000',
		icon: 'blue_diamond.png',
		difficulty: 'hard',
		category: 'trading',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium'
	},
	{
		id: 'all_in',
		name: 'All In',
		description: 'Spend 95% of your cash on one buy',
		icon: 'clock.png',
		difficulty: 'medium',
		category: 'trading',
		cashReward: 5000,
		gemReward: 25
	},
	{
		id: 'hold_10_coins',
		name: 'Diversified',
		description: 'Hold 10 coins at once',
		icon: 'shield.png',
		difficulty: 'medium',
		category: 'trading',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'holdings',
		targetValue: 10
	},
	{
		id: 'hold_25_coins',
		name: 'Index Fund',
		description: 'Hold 25 coins at once',
		icon: 'chest.png',
		difficulty: 'hard',
		category: 'trading',
		cashReward: 15000,
		gemReward: 50,
		stat: 'holdings',
		targetValue: 25
	},
	{
		id: 'diamond_hands',
		name: 'Diamond Hands',
		description: 'Hold one coin for 30 days',
		icon: 'gold_diamond.png',
		difficulty: 'hard',
		category: 'trading',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium'
	},
	{
		id: 'true_dedication',
		name: 'True Believer',
		description: 'Buy $1,000 of the same coin 14 days in a row without selling it',
		icon: 'heart.png',
		difficulty: 'hard',
		category: 'trading',
		cashReward: 20000,
		gemReward: 75,
		stat: 'dedication',
		targetValue: 14
	},
	{
		id: 'volume_10m',
		name: 'Volume King',
		description: 'Trade $10,000,000 in total',
		icon: 'crown.png',
		difficulty: 'legendary',
		category: 'trading',
		cashReward: 50000,
		gemReward: 200,
		stat: 'volume',
		targetValue: 10000000
	},
	{
		id: 'broke',
		name: 'Down Bad',
		description: 'Drop below $1 in cash',
		icon: 'red_crystal.png',
		difficulty: 'easy',
		category: 'wealth',
		cashReward: 2500,
		gemReward: 10
	},
	{
		id: 'portfolio_1k',
		name: 'First Comma',
		description: 'Be worth $1,000',
		icon: 'green_cash.png',
		difficulty: 'easy',
		category: 'wealth',
		cashReward: 1000,
		gemReward: 5,
		stat: 'netWorth',
		targetValue: 1000
	},
	{
		id: 'portfolio_100k',
		name: 'Six Figures',
		description: 'Be worth $100,000',
		icon: 'blue_cash.png',
		difficulty: 'medium',
		category: 'wealth',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'netWorth',
		targetValue: 100000
	},
	{
		id: 'portfolio_1m',
		name: 'Millionaire',
		description: 'Be worth $1,000,000',
		icon: 'purple_cash.png',
		difficulty: 'hard',
		category: 'wealth',
		cashReward: 15000,
		gemReward: 75,
		stat: 'netWorth',
		targetValue: 1000000
	},
	{
		id: 'portfolio_100m',
		name: 'Generational Wealth',
		description: 'Be worth $100,000,000',
		icon: 'gold_coin.png',
		difficulty: 'legendary',
		category: 'wealth',
		cashReward: 75000,
		gemReward: 200,
		stat: 'netWorth',
		targetValue: 100000000
	},
	{
		id: 'portfolio_1b',
		name: 'Billionaire',
		description: 'Be worth $1,000,000,000',
		icon: 'gold_coin.png',
		difficulty: 'legendary',
		category: 'wealth',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'mythic',
		stat: 'netWorth',
		targetValue: 1000000000
	},
	{
		id: 'create_coin',
		name: 'Minter',
		description: 'Create a coin',
		icon: 'green_crystal.png',
		difficulty: 'easy',
		category: 'creation',
		cashReward: 2000,
		gemReward: 10,
		stat: 'coinsCreated',
		targetValue: 1
	},
	{
		id: 'create_5',
		name: 'Serial Minter',
		description: 'Create 5 coins',
		icon: 'blue_crystal.png',
		difficulty: 'medium',
		category: 'creation',
		cashReward: 5000,
		gemReward: 25,
		stat: 'coinsCreated',
		targetValue: 5
	},
	{
		id: 'create_25',
		name: 'Coin Factory',
		description: 'Create 25 coins',
		icon: 'yellow_crystal.png',
		difficulty: 'hard',
		category: 'creation',
		cashReward: 25000,
		gemReward: 100,
		stat: 'coinsCreated',
		targetValue: 25
	},
	{
		id: 'rug_pull',
		name: 'Rug Lord',
		description: "Halve a coin's price with one sell",
		icon: 'sword.png',
		difficulty: 'hard',
		category: 'creation',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium'
	},
	{
		id: 'moon_100x',
		name: 'To the Moon',
		description: 'Get a coin you created to $1',
		icon: 'rocket.png',
		difficulty: 'legendary',
		category: 'creation',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'legendary'
	},
	{
		id: 'first_arcade',
		name: 'Feeling Lucky',
		description: 'Play an arcade game',
		icon: 'dice.png',
		difficulty: 'easy',
		category: 'arcade',
		cashReward: 1000,
		gemReward: 5,
		stat: 'arcadeGames',
		targetValue: 1
	},
	{
		id: 'arcade_100',
		name: 'Degen',
		description: 'Play 100 arcade games',
		icon: 'target.png',
		difficulty: 'medium',
		category: 'arcade',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'arcadeGames',
		targetValue: 100
	},
	{
		id: 'arcade_1000',
		name: 'No Sunlight',
		description: 'Play 1,000 arcade games',
		icon: 'upgrade.png',
		difficulty: 'hard',
		category: 'arcade',
		cashReward: 25000,
		gemReward: 100,
		stat: 'arcadeGames',
		targetValue: 1000
	},
	{
		id: 'arcade_wager_100k',
		name: 'High Roller',
		description: 'Bet $100,000 in total',
		icon: 'purple_diamond.png',
		difficulty: 'hard',
		category: 'arcade',
		cashReward: 15000,
		gemReward: 50,
		stat: 'arcadeWagered',
		targetValue: 100000
	},
	{
		id: 'blackjack_21',
		name: 'Twenty-One',
		description: 'Win a blackjack hand with 21',
		icon: 'blackjack21.png',
		difficulty: 'easy',
		category: 'arcade',
		cashReward: 5000,
		gemReward: 25
	},
	{
		id: 'slots_jackpot',
		name: 'Jackpot',
		description: 'Hit three of a kind on slots',
		icon: 'luckyblock.png',
		difficulty: 'medium',
		category: 'arcade',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard'
	},
	{
		id: 'risk_biscuit',
		name: 'Risk It for the Biscuit',
		description: 'Bet $25,000 or more and win',
		icon: 'warning.png',
		difficulty: 'hard',
		category: 'arcade',
		cashReward: 10000,
		gemReward: 50
	},
	{
		id: 'win_streak_5',
		name: 'Lucky Streak',
		description: 'Win 5 arcade games in a row',
		icon: 'torch_yellow.png',
		difficulty: 'hard',
		category: 'arcade',
		cashReward: 15000,
		gemReward: 75,
		stat: 'arcadeStreak',
		targetValue: 5
	},
	{
		id: 'win_streak_10',
		name: 'Ask for the Manager',
		description: 'Win 10 arcade games in a row',
		icon: 'fire.png',
		difficulty: 'legendary',
		category: 'arcade',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'legendary',
		stat: 'arcadeStreak',
		targetValue: 10
	},
	{
		id: 'mines_15',
		name: 'Minesweeper Pro',
		description: 'Reveal 15 safe tiles in Mines and cash out',
		icon: 'clover.png',
		difficulty: 'hard',
		category: 'arcade',
		cashReward: 10000,
		gemReward: 50
	},
	{
		id: 'mines_24',
		name: 'Needle in a Minefield',
		description: 'Win Mines with 24 mines',
		icon: 'skull.png',
		difficulty: 'hard',
		category: 'arcade',
		cashReward: 15000,
		gemReward: 50
	},
	{
		id: 'mines_21',
		name: 'Cloud Nine',
		description: 'Clear all 22 safe tiles with 3 mines',
		icon: 'cloud.png',
		difficulty: 'legendary',
		category: 'arcade',
		cashReward: 50000,
		gemReward: 200
	},
	{
		id: 'tower_god',
		name: 'Tower God',
		description: 'Cash out on floor 10 on hard with a $10 bet or more',
		icon: 'elevator.png',
		difficulty: 'legendary',
		category: 'arcade',
		cashReward: 100000,
		gemReward: 600
	},
	{
		id: 'arcade_losses_50k',
		name: 'House Always Wins',
		description: 'Lose $50,000 in total',
		icon: 'red_diamond.png',
		difficulty: 'medium',
		category: 'arcade',
		cashReward: 5000,
		gemReward: 25,
		stat: 'arcadeLosses',
		targetValue: 50000
	},
	{
		id: 'arcade_losses_1m',
		name: 'Professional Donor',
		description: 'Lose $1,000,000 in total',
		icon: 'x.png',
		difficulty: 'legendary',
		category: 'arcade',
		cashReward: 100000,
		gemReward: 225,
		stat: 'arcadeLosses',
		targetValue: 1000000
	},
	{
		id: 'arcade_wins_500k',
		name: 'Beat the House',
		description: 'Win $500,000 in total',
		icon: 'trophy.png',
		difficulty: 'legendary',
		category: 'arcade',
		cashReward: 50000,
		gemReward: 150,
		stat: 'arcadeWins',
		targetValue: 500000
	},
	{
		id: 'arcade_wins_1m',
		name: 'Banned from Vegas',
		description: 'Win $1,000,000 in total',
		icon: 'fire.png',
		difficulty: 'legendary',
		category: 'arcade',
		cashReward: 100000,
		gemReward: 225,
		stat: 'arcadeWins',
		targetValue: 1000000
	},
	{
		id: 'first_claim',
		name: 'Early Bird',
		description: 'Claim a daily reward',
		icon: 'gift.png',
		difficulty: 'easy',
		category: 'streaks',
		cashReward: 1000,
		gemReward: 5,
		stat: 'rewardsClaimed',
		targetValue: 0.01
	},
	{
		id: 'streak_7',
		name: 'One Week In',
		description: 'Reach a 7-day streak',
		icon: 'calendar.png',
		difficulty: 'medium',
		category: 'streaks',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'loginStreak',
		targetValue: 7
	},
	{
		id: 'streak_14',
		name: 'Committed',
		description: 'Reach a 14-day streak',
		icon: 'torch_green.png',
		difficulty: 'medium',
		category: 'streaks',
		cashReward: 7500,
		gemReward: 25,
		stat: 'loginStreak',
		targetValue: 14
	},
	{
		id: 'streak_30',
		name: 'Obsessed',
		description: 'Reach a 30-day streak',
		icon: 'torch_purple.png',
		difficulty: 'hard',
		category: 'streaks',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium',
		stat: 'loginStreak',
		targetValue: 30
	},
	{
		id: 'streak_100',
		name: 'Part of the Furniture',
		description: 'Reach a 100-day streak',
		icon: 'torch_yellow.png',
		difficulty: 'legendary',
		category: 'streaks',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'mythic',
		stat: 'loginStreak',
		targetValue: 100
	},
	{
		id: 'rewards_100k',
		name: 'On the Payroll',
		description: 'Claim $100,000 in daily rewards',
		icon: 'magnet.png',
		difficulty: 'hard',
		category: 'streaks',
		cashReward: 15000,
		gemReward: 50,
		stat: 'rewardsClaimed',
		targetValue: 100000
	},
	{
		id: 'prestige_1',
		name: 'Reset Button',
		description: 'Reach Prestige I',
		icon: 'teleporter.png',
		difficulty: 'medium',
		category: 'prestige',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'prestige',
		targetValue: 1
	},
	{
		id: 'prestige_3',
		name: 'Grindset',
		description: 'Reach Prestige III',
		icon: 'scroll.png',
		difficulty: 'hard',
		category: 'prestige',
		cashReward: 15000,
		gemReward: 50,
		stat: 'prestige',
		targetValue: 3
	},
	{
		id: 'prestige_5',
		name: 'Ascended',
		description: 'Reach Prestige V',
		icon: 'green_diamond.png',
		difficulty: 'legendary',
		category: 'prestige',
		cashReward: 50000,
		gemReward: 200,
		stat: 'prestige',
		targetValue: 5
	},
	{
		id: 'prestige_7',
		name: 'Nine Lives',
		description: 'Reach Prestige VII',
		icon: 'green_diamond.png',
		difficulty: 'legendary',
		category: 'prestige',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'mythic',
		stat: 'prestige',
		targetValue: 7
	},
	{
		id: 'first_bet',
		name: 'Crystal Ball',
		description: 'Bet on a Hopium question',
		icon: 'balloon.png',
		difficulty: 'easy',
		category: 'hopium',
		cashReward: 1000,
		gemReward: 5,
		stat: 'betsPlaced',
		targetValue: 1
	},
	{
		id: 'create_10_questions',
		name: 'Question Master',
		description: 'Ask 10 Hopium questions',
		icon: 'pencil.png',
		difficulty: 'medium',
		category: 'hopium',
		cashReward: 5000,
		gemReward: 25,
		stat: 'questionsAsked',
		targetValue: 10
	},
	{
		id: 'win_10_bets',
		name: 'Oracle',
		description: 'Win 10 Hopium bets',
		icon: 'book.png',
		difficulty: 'medium',
		category: 'hopium',
		cashReward: 10000,
		gemReward: 25,
		stat: 'betsWon',
		targetValue: 10
	},
	{
		id: 'win_50_bets',
		name: 'Prophet',
		description: 'Win 50 Hopium bets',
		icon: 'key.png',
		difficulty: 'legendary',
		category: 'hopium',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'legendary',
		stat: 'betsWon',
		targetValue: 50
	},
	{
		id: 'update_bio',
		name: 'Who Are You?',
		description: 'Write something about yourself',
		icon: 'save.png',
		difficulty: 'easy',
		category: 'social',
		cashReward: 2000,
		gemReward: 10,
		stat: 'bioWritten',
		targetValue: 1
	},
	{
		id: 'friends_5',
		name: 'Inner Circle',
		description: 'Have 5 friends',
		icon: 'heart.png',
		difficulty: 'easy',
		category: 'social',
		cashReward: 2500,
		gemReward: 10,
		stat: 'friends',
		targetValue: 5
	},
	{
		id: 'followers_25',
		name: 'Influencer',
		description: 'Have 25 followers',
		icon: 'locationpin.png',
		difficulty: 'hard',
		category: 'social',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium',
		stat: 'followers',
		targetValue: 25
	},
	{
		id: 'comments_25',
		name: 'Socialite',
		description: 'Post 25 comments',
		icon: 'locationpin.png',
		difficulty: 'medium',
		category: 'social',
		cashReward: 5000,
		gemReward: 15,
		stat: 'comments',
		targetValue: 25
	},
	{
		id: 'comments_50',
		name: 'Yapper',
		description: 'Post 50 comments',
		icon: 'chat.png',
		difficulty: 'medium',
		category: 'social',
		cashReward: 7500,
		gemReward: 15,
		stat: 'comments',
		targetValue: 50
	},
	{
		id: 'transfers_10_users',
		name: 'Generous',
		description: 'Send money to 10 people',
		icon: 'creditcard.png',
		difficulty: 'medium',
		category: 'social',
		cashReward: 5000,
		gemReward: 25,
		stat: 'recipients',
		targetValue: 10
	},
	{
		id: 'transfer_500k',
		name: 'Big Tipper',
		description: 'Send $500,000 in total',
		icon: 'wheat.png',
		difficulty: 'hard',
		category: 'social',
		cashReward: 25000,
		gemReward: 75,
		stat: 'sent',
		targetValue: 500000
	},
	{
		id: 'received_from_15',
		name: 'A Celebrity?',
		description: 'Get money from 15 people',
		icon: 'ticket.png',
		difficulty: 'hard',
		category: 'social',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium',
		stat: 'senders',
		targetValue: 15
	},
	{
		id: 'top_rugpuller',
		name: 'Top Rugpuller',
		description: 'Be first on the daily rugpullers board',
		icon: 'smiling_face_with_horns.png',
		difficulty: 'hard',
		category: 'social',
		cashReward: 10000,
		gemReward: 50
	},
	{
		id: 'open_10_crates',
		name: 'Unboxing Video',
		description: 'Open 10 crates',
		icon: 'box.png',
		difficulty: 'easy',
		category: 'shop',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'cratesOpened',
		targetValue: 10
	},
	{
		id: 'open_50_crates',
		name: 'Crate Addict',
		description: 'Open 50 crates',
		icon: 'box.png',
		difficulty: 'hard',
		category: 'shop',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium',
		stat: 'cratesOpened',
		targetValue: 50
	},
	{
		id: 'open_200_crates',
		name: 'If I Fits, I Sits',
		description: 'Open 200 crates',
		icon: 'box.png',
		difficulty: 'legendary',
		category: 'shop',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'mythic',
		stat: 'cratesOpened',
		targetValue: 200
	},
	{
		id: 'own_5_colors',
		name: 'Collector',
		description: 'Own 5 name colors',
		icon: 'lock.png',
		difficulty: 'medium',
		category: 'shop',
		cashReward: 10000,
		gemReward: 50,
		stat: 'colors',
		targetValue: 5
	},
	{
		id: 'own_10_colors',
		name: 'Paint Shop',
		description: 'Own 10 name colors',
		icon: 'lock.png',
		difficulty: 'hard',
		category: 'shop',
		cashReward: 20000,
		gemReward: 70,
		stat: 'colors',
		targetValue: 10
	},
	{
		id: 'own_15_colors',
		name: 'Color Theory',
		description: 'Own 15 name colors',
		icon: 'lock.png',
		difficulty: 'hard',
		category: 'shop',
		cashReward: 30000,
		gemReward: 120,
		stat: 'colors',
		targetValue: 15
	},
	{
		id: 'own_40_colors',
		name: 'Full Palette',
		description: 'Own 40 name colors',
		icon: 'lock.png',
		difficulty: 'legendary',
		category: 'shop',
		cashReward: 75000,
		gemReward: 250,
		stat: 'colors',
		targetValue: 40
	},
	{
		id: 'account_6mo',
		name: 'Veteran',
		description: 'Have an account for 6 months',
		icon: 'shoe.png',
		difficulty: 'medium',
		category: 'special',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'standard',
		stat: 'accountDays',
		targetValue: 180
	},
	{
		id: 'account_1y',
		name: 'Old Cat',
		description: 'Have an account for a year',
		icon: 'calendar.png',
		difficulty: 'hard',
		category: 'special',
		cashReward: 25000,
		gemReward: 100,
		stat: 'accountDays',
		targetValue: 365
	},
	{
		id: 'season_entry',
		name: 'Clean Slate',
		description: 'Enter a ranked season',
		icon: 'season_clean_slate.png',
		difficulty: 'easy',
		category: 'season',
		cashReward: 2500,
		gemReward: 10,
		stat: 'seasons',
		targetValue: 1
	},
	{
		id: 'season_double',
		name: 'Doubled Down',
		description: 'Double your starting stake in a season',
		icon: 'season_doubled_down.png',
		difficulty: 'medium',
		category: 'season',
		cashReward: 7500,
		gemReward: 25
	},
	{
		id: 'season_10x',
		name: 'Order of Magnitude',
		description: 'Grow your season stake 10 times over',
		icon: 'season_order_of_magnitude.png',
		difficulty: 'hard',
		category: 'season',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'premium'
	},
	{
		id: 'season_100x',
		name: 'Parabolic',
		description: 'Grow your season stake 100 times over',
		icon: 'season_parabolic.png',
		difficulty: 'legendary',
		category: 'season',
		cashReward: 100000,
		gemReward: 250
	},
	{
		id: 'season_underdog',
		name: 'Underdog',
		description: 'Finish a season in the top 10',
		icon: 'season_underdog.png',
		difficulty: 'hard',
		category: 'season',
		cashReward: 20000,
		gemReward: 75
	},
	{
		id: 'season_podium',
		name: 'On the Podium',
		description: 'Finish a season in the top 3',
		icon: 'season_podium.png',
		difficulty: 'hard',
		category: 'season',
		cashReward: 30000,
		gemReward: 100
	},
	{
		id: 'season_champion',
		name: 'Season Champion',
		description: 'Win a season',
		icon: 'season_champion.png',
		difficulty: 'legendary',
		category: 'season',
		cashReward: 0,
		gemReward: 0,
		crateReward: 'mythic'
	},
	{
		id: 'season_dynasty',
		name: 'Dynasty',
		description: 'Win 2 seasons',
		icon: 'season_dynasty.png',
		difficulty: 'legendary',
		category: 'season',
		cashReward: 250000,
		gemReward: 500,
		stat: 'seasonWins',
		targetValue: 2
	},
	{
		id: 'season_regular',
		name: 'Regular',
		description: 'Compete in 3 seasons',
		icon: 'season_regular.png',
		difficulty: 'medium',
		category: 'season',
		cashReward: 10000,
		gemReward: 30,
		stat: 'seasons',
		targetValue: 3
	},
	{
		id: 'season_veteran',
		name: 'Old Guard',
		description: 'Compete in 10 seasons',
		icon: 'season_old_guard.png',
		difficulty: 'legendary',
		category: 'season',
		cashReward: 75000,
		gemReward: 200,
		stat: 'seasons',
		targetValue: 10
	}
];

export const ACHIEVEMENTS_MAP: Record<string, AchievementDef> = Object.fromEntries(
	ACHIEVEMENTS.map((a) => [a.id, a])
);

export const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = [
	'trading',
	'wealth',
	'creation',
	'arcade',
	'streaks',
	'prestige',
	'hopium',
	'social',
	'shop',
	'special',
	'season'
];
