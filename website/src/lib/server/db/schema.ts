import {
	pgTable,
	text,
	timestamp,
	boolean,
	decimal,
	serial,
	varchar,
	integer,
	primaryKey,
	pgEnum,
	index,
	unique,
	check,
	bigint
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const transactionTypeEnum = pgEnum('transaction_type', [
	'BUY',
	'SELL',
	'TRANSFER_IN',
	'TRANSFER_OUT',
	'BURN'
]);
export const predictionMarketEnum = pgEnum('prediction_market_status', [
	'ACTIVE',
	'RESOLVED',
	'CANCELLED'
]);
export const notificationTypeEnum = pgEnum('notification_type', [
	'HOPIUM',
	'SYSTEM',
	'TRANSFER',
	'RUG_PULL',
	'MENTION',
	'BATTLEPASS',
	'FRIEND',
	'DM'
]);
export const shopItemTypeEnum = pgEnum('shop_item_type', ['namecolor']);
export const promoRewardTypeEnum = pgEnum('promo_reward_type', ['BASE_CURRENCY', 'GEMS', 'COIN']);
export const seasonStatusEnum = pgEnum('season_status', ['UPCOMING', 'ACTIVE', 'ENDED']);
export const seasonTrophyTierEnum = pgEnum('season_trophy_tier', [
	'CHAMPION',
	'RUNNER_UP',
	'THIRD',
	'TOP_10',
	'TOP_100',
	'PARTICIPANT'
]);

export const user = pgTable(
	'user',
	{
		id: serial('id').primaryKey(),
		name: text('name').notNull(),
		email: text('email').notNull().unique(),
		emailVerified: boolean('email_verified').notNull().default(false),
		image: text('image'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
		// @ts-expect-error
		flags: bigint('flags', { mode: 'bigint' }).notNull().default('0'), // Check /website/src/lib/data/flags.ts

		// LEGACY: Getting removed after everything is done
		disableMentions: boolean('disable_mentions').notNull().default(false),

		isBanned: boolean('is_banned').default(false),
		banReason: text('ban_reason'),
		banExpires: timestamp('ban_expires', { withTimezone: true }),
		baseCurrencyBalance: decimal('base_currency_balance', {
			precision: 30,
			scale: 8
		})
			.notNull()
			.default('100.00000000'), // $100
		bio: varchar('bio', { length: 160 }).default('An profile on Catplay!'),
		country: varchar('country', { length: 2 }),
		gender: varchar('gender', { length: 30 }),
		username: varchar('username', { length: 30 }).notNull().unique(),

		volumeMaster: decimal('volume_master', { precision: 3, scale: 2 }).notNull().default('0.70'),
		volumeMuted: boolean('volume_muted').notNull().default(false),

		lastRewardClaim: timestamp('last_reward_claim', { withTimezone: true }),
		totalRewardsClaimed: decimal('total_rewards_claimed', {
			precision: 30,
			scale: 8
		})
			.notNull()
			.default('0.00000000'),
		loginStreak: integer('login_streak').notNull().default(0),
		prestigeLevel: integer('prestige_level').default(0),
		arcadeLosses: decimal('gambling_losses', {
			precision: 30,
			scale: 8
		})
			.notNull()
			.default('0.00000000'),
		arcadeWins: decimal('gambling_wins', {
			precision: 30,
			scale: 8
		})
			.notNull()
			.default('0.00000000'),
		totalArcadeGamesPlayed: integer('total_arcade_games_played').notNull().default(0),
		arcadeWinStreak: integer('arcade_win_streak').notNull().default(0),
		arcadeBestWinStreak: integer('arcade_best_win_streak').notNull().default(0),
		totalArcadeWagered: decimal('total_arcade_wagered', {
			precision: 30,
			scale: 8
		})
			.notNull()
			.default('0.00000000'),
		cratesOpened: integer('crates_opened').notNull().default(0),
		gems: integer('gems').notNull().default(0),
		nameColor: text('name_color'),
		timezone: integer('timezone').default(0),
		halloweenBadge2026: boolean('halloween_badge_2026').notNull().default(false),
		signupIp: text('signup_ip'),
		altWarning: text('alt_warning'),
		signupDeviceId: text('signup_device_id'),
		twoFactorEnabled: boolean('two_factor_enabled').notNull().default(false),
		emailCodeRequired: boolean('email_code_required').notNull().default(false),
		notifyPasswordChanges: boolean('notify_password_changes').notNull().default(true),
		notifyEmailChanges: boolean('notify_email_changes').notNull().default(true),
		notifyPasskeys: boolean('notify_passkeys').notNull().default(true),
		notifySignIns: boolean('notify_sign_ins').notNull().default(true)
	},
	(table) => {
		return {
			usernameIdx: index('user_username_idx').on(table.username),
			isBannedIdx: index('user_is_banned_idx').on(table.isBanned),
			createdAtIdx: index('user_created_at_idx').on(table.createdAt),
			updatedAtIdx: index('user_updated_at_idx').on(table.updatedAt),
			signupIpIdx: index('user_signup_ip_idx').on(table.signupIp),
			signupDeviceIdx: index('user_signup_device_idx').on(table.signupDeviceId)
		};
	}
);

export const session = pgTable('session', {
	id: serial('id').primaryKey(),
	expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
	token: text('token').notNull().unique(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	ipAddress: text('ip_address'),
	userAgent: text('user_agent'),
	userId: integer('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' })
});

export const account = pgTable('account', {
	id: serial('id').primaryKey(),
	accountId: text('account_id').notNull(),
	providerId: text('provider_id').notNull(),
	userId: integer('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	accessToken: text('access_token'),
	refreshToken: text('refresh_token'),
	idToken: text('id_token'),
	accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
	refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
	scope: text('scope'),
	password: text('password'),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const verification = pgTable('verification', {
	id: serial('id').primaryKey(),
	identifier: text('identifier').notNull(),
	value: text('value').notNull(),
	expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

export const passkey = pgTable(
	'passkey',
	{
		id: serial('id').primaryKey(),
		name: text('name'),
		publicKey: text('public_key').notNull(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		credentialID: text('credential_id').notNull().unique(),
		counter: integer('counter').notNull().default(0),
		deviceType: text('device_type').notNull(),
		backedUp: boolean('backed_up').notNull().default(false),
		transports: text('transports'),
		aaguid: text('aaguid'),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
	},
	(table) => ({
		userIdIdx: index('passkey_user_id_idx').on(table.userId),
		credentialIdx: index('passkey_credential_id_idx').on(table.credentialID)
	})
);

export const twoFactor = pgTable(
	'two_factor',
	{
		id: serial('id').primaryKey(),
		secret: text('secret').notNull(),
		backupCodes: text('backup_codes').notNull(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		verified: boolean('verified').notNull().default(true),
		failedVerificationCount: integer('failed_verification_count').notNull().default(0),
		lockedUntil: timestamp('locked_until', { withTimezone: true })
	},
	(table) => ({
		secretIdx: index('two_factor_secret_idx').on(table.secret),
		userIdIdx: index('two_factor_user_id_idx').on(table.userId)
	})
);

export const coin = pgTable(
	'coin',
	{
		id: serial('id').primaryKey(),
		name: varchar('name', { length: 45 }).notNull(),
		symbol: varchar('symbol', { length: 16 }).notNull().unique(),
		icon: text('icon'), // New field for coin icon
		creatorId: integer('creator_id').references(() => user.id, { onDelete: 'set null' }), // Coin can exist even if creator is deleted
		initialSupply: decimal('initial_supply', { precision: 30, scale: 8 }).notNull(),
		circulatingSupply: decimal('circulating_supply', { precision: 30, scale: 8 }).notNull(),
		currentPrice: decimal('current_price', { precision: 30, scale: 8 }).notNull(), // Price in base currency
		marketCap: decimal('market_cap', { precision: 42, scale: 2 }).notNull(),
		volume24h: decimal('volume_24h', { precision: 42, scale: 2 }).default('0.00'),
		change24h: decimal('change_24h', { precision: 14, scale: 4 }).default('0.0000'), // Percentage, capped at ±9,999,999.9999
		poolCoinAmount: decimal('pool_coin_amount', { precision: 30, scale: 8 })
			.notNull()
			.default('0.00000000'),
		poolBaseCurrencyAmount: decimal('pool_base_currency_amount', { precision: 30, scale: 8 })
			.notNull()
			.default('0.00000000'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
		isListed: boolean('is_listed').default(true).notNull(),
		tradingUnlocksAt: timestamp('trading_unlocks_at'),
		isLocked: boolean('is_locked').default(true).notNull()
	},
	(table) => {
		return {
			symbolIdx: index('coin_symbol_idx').on(table.symbol),
			creatorIdIdx: index('coin_creator_id_idx').on(table.creatorId),
			isListedIdx: index('coin_is_listed_idx').on(table.isListed),
			marketCapIdx: index('coin_market_cap_idx').on(table.marketCap),
			currentPriceIdx: index('coin_current_price_idx').on(table.currentPrice),
			change24hIdx: index('coin_change24h_idx').on(table.change24h),
			volume24hIdx: index('coin_volume24h_idx').on(table.volume24h),
			createdAtIdx: index('coin_created_at_idx').on(table.createdAt)
		};
	}
);

export const userPortfolio = pgTable(
	'user_portfolio',
	{
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		coinId: integer('coin_id')
			.notNull()
			.references(() => coin.id, { onDelete: 'cascade' }),
		quantity: decimal('quantity', { precision: 30, scale: 8 }).notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => {
		return {
			pk: primaryKey({ columns: [table.userId, table.coinId] })
		};
	}
);

export const transaction = pgTable(
	'transaction',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id').references(() => user.id, { onDelete: 'set null' }),
		coinId: integer('coin_id')
			.notNull()
			.references(() => coin.id, { onDelete: 'cascade' }),
		type: transactionTypeEnum('type').notNull(),
		quantity: decimal('quantity', { precision: 30, scale: 8 }).notNull(),
		pricePerCoin: decimal('price_per_coin', { precision: 30, scale: 8 }).notNull(),
		totalBaseCurrencyAmount: decimal('total_base_currency_amount', {
			precision: 30,
			scale: 8
		}).notNull(),
		timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
		recipientUserId: integer('recipient_user_id').references(() => user.id, {
			onDelete: 'set null'
		}),
		senderUserId: integer('sender_user_id').references(() => user.id, { onDelete: 'set null' }),
		note: varchar('note', { length: 500 }),
		currencyType: varchar('currency_type', { length: 20 }).default('cash'),
		viaPromo: boolean('via_promo').notNull().default(false) // a player's promo code was redeemed
	},
	(table) => {
		return {
			userIdIdx: index('transaction_user_id_idx').on(table.userId),
			coinIdIdx: index('transaction_coin_id_idx').on(table.coinId),
			typeIdx: index('transaction_type_idx').on(table.type),
			timestampIdx: index('transaction_timestamp_idx').on(table.timestamp),
			userCoinIdx: index('transaction_user_coin_idx').on(table.userId, table.coinId),
			coinTypeIdx: index('transaction_coin_type_idx').on(table.coinId, table.type)
		};
	}
);

export const priceHistory = pgTable('price_history', {
	id: serial('id').primaryKey(),
	coinId: integer('coin_id')
		.notNull()
		.references(() => coin.id, { onDelete: 'cascade' }),
	price: decimal('price', { precision: 30, scale: 8 }).notNull(),
	timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow()
});

export const comment = pgTable(
	'comment',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id').references(() => user.id, { onDelete: 'set null' }),
		coinId: integer('coin_id')
			.notNull()
			.references(() => coin.id, { onDelete: 'cascade' }),
		content: varchar('content', { length: 500 }).notNull(),
		likesCount: integer('likes_count').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
		isDeleted: boolean('is_deleted').default(false).notNull()
	},
	(table) => {
		return {
			userIdIdx: index('comment_user_id_idx').on(table.userId),
			coinIdIdx: index('comment_coin_id_idx').on(table.coinId)
		};
	}
);

export const commentLike = pgTable(
	'comment_like',
	{
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		commentId: integer('comment_id')
			.notNull()
			.references(() => comment.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => {
		return {
			pk: primaryKey({ columns: [table.userId, table.commentId] })
		};
	}
);

export const promoCode = pgTable('promo_code', {
	id: serial('id').primaryKey(),
	code: varchar('code', { length: 50 }).notNull().unique(),
	description: text('description'),
	rewardAmount: decimal('reward_amount', { precision: 30, scale: 8 }).notNull(),
	rewardType: promoRewardTypeEnum('reward_type').notNull().default('BASE_CURRENCY'),
	maxUses: integer('max_uses'), // null = unlimited
	isActive: boolean('is_active').notNull().default(true),
	isSecret: boolean('is_secret').notNull().default(false),
	expiresAt: timestamp('expires_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	createdBy: integer('created_by').references(() => user.id, { onDelete: 'set null' }),
	// Player-made codes pay out of the creator's own balance; admin codes mint the reward.
	fundedByCreator: boolean('funded_by_creator').notNull().default(false),
	coinId: integer('coin_id').references(() => coin.id, { onDelete: 'set null' })
});

export const promoCodeRedemption = pgTable(
	'promo_code_redemption',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id').references(() => user.id, { onDelete: 'cascade' }),
		promoCodeId: integer('promo_code_id')
			.notNull()
			.references(() => promoCode.id),
		rewardAmount: decimal('reward_amount', { precision: 30, scale: 8 }).notNull(),
		rewardType: promoRewardTypeEnum('reward_type').notNull().default('BASE_CURRENCY'),
		redeemedAt: timestamp('redeemed_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		userPromoUnique: unique().on(table.userId, table.promoCodeId)
	})
);

export const predictionQuestion = pgTable(
	'prediction_question',
	{
		id: serial('id').primaryKey(),
		creatorId: integer('creator_id').references(() => user.id, { onDelete: 'set null' }),
		question: varchar('question', { length: 200 }).notNull(),
		status: predictionMarketEnum('status').notNull().default('ACTIVE'),
		resolutionDate: timestamp('resolution_date', { withTimezone: true }).notNull(),
		aiResolution: boolean('ai_resolution'), // true = YES, false = NO, null = unresolved
		totalYesAmount: decimal('total_yes_amount', { precision: 30, scale: 8 })
			.notNull()
			.default('0.00000000'),
		totalNoAmount: decimal('total_no_amount', { precision: 30, scale: 8 })
			.notNull()
			.default('0.00000000'),

		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		resolvedAt: timestamp('resolved_at', { withTimezone: true }),

		requiresWebSearch: boolean('requires_web_search').notNull().default(false),
		validationReason: text('validation_reason')
	},
	(table) => {
		return {
			creatorIdIdx: index('prediction_question_creator_id_idx').on(table.creatorId),
			statusIdx: index('prediction_question_status_idx').on(table.status),
			resolutionDateIdx: index('prediction_question_resolution_date_idx').on(table.resolutionDate),
			statusResolutionIdx: index('prediction_question_status_resolution_idx').on(
				table.status,
				table.resolutionDate
			)
		};
	}
);

export const predictionBet = pgTable(
	'prediction_bet',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id').references(() => user.id, { onDelete: 'set null' }),
		questionId: integer('question_id')
			.notNull()
			.references(() => predictionQuestion.id, { onDelete: 'cascade' }),
		side: boolean('side').notNull(), // true = YES, false = NO
		amount: decimal('amount', { precision: 30, scale: 8 }).notNull(),
		actualWinnings: decimal('actual_winnings', { precision: 30, scale: 8 }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		settledAt: timestamp('settled_at', { withTimezone: true })
	},
	(table) => {
		return {
			userIdIdx: index('prediction_bet_user_id_idx').on(table.userId),
			questionIdIdx: index('prediction_bet_question_id_idx').on(table.questionId),
			userQuestionIdx: index('prediction_bet_user_question_idx').on(table.userId, table.questionId),
			createdAtIdx: index('prediction_bet_created_at_idx').on(table.createdAt)
		};
	}
);

export const accountDeletionRequest = pgTable(
	'account_deletion_request',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' })
			.unique(),
		requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
		scheduledDeletionAt: timestamp('scheduled_deletion_at', { withTimezone: true }).notNull(),
		reason: text('reason'),
		isProcessed: boolean('is_processed').notNull().default(false)
	},
	(table) => {
		return {
			userIdIdx: index('account_deletion_request_user_id_idx').on(table.userId),
			scheduledDeletionIdx: index('account_deletion_request_scheduled_deletion_idx').on(
				table.scheduledDeletionAt
			),
			oneOpenRequest: index('account_deletion_request_open_idx')
				.on(table.userId)
				.where(sql`is_processed = false`)
		};
	}
);

export const notifications = pgTable(
	'notification',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		type: notificationTypeEnum('type').notNull(),
		title: varchar('title', { length: 200 }).notNull(),
		message: text('message').notNull(),
		link: text('link'),
		isRead: boolean('is_read').notNull().default(false),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => {
		return {
			userIdIdx: index('notification_user_id_idx').on(table.userId),
			typeIdx: index('notification_type_idx').on(table.type),
			isReadIdx: index('notification_is_read_idx').on(table.isRead),
			createdAtIdx: index('notification_created_at_idx').on(table.createdAt)
		};
	}
);

export const apikey = pgTable(
	'apikey',
	{
		id: serial('id').primaryKey(),
		name: text('name'),
		start: text('start'),
		prefix: text('prefix'),
		key: text('key').notNull(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		referenceId: text('reference_id'),
		configId: text('config_id'),
		refillInterval: integer('refill_interval'),
		refillAmount: integer('refill_amount'),
		lastRefillAt: timestamp('last_refill_at'),
		enabled: boolean('enabled'),
		rateLimitEnabled: boolean('rate_limit_enabled'),
		rateLimitTimeWindow: integer('rate_limit_time_window'),
		rateLimitMax: integer('rate_limit_max'),
		requestCount: integer('request_count'),
		remaining: integer('remaining'),
		lastRequest: timestamp('last_request'),
		expiresAt: timestamp('expires_at'),
		createdAt: timestamp('created_at').notNull(),
		updatedAt: timestamp('updated_at').notNull(),
		permissions: text('permissions'),
		metadata: text('metadata')
	},
	(table) => ({
		userIdx: index('idx_apikey_user').on(table.userId)
	})
);

export const gemTransactions = pgTable(
	'gem_transactions',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		polarOrderId: varchar('polar_order_id', { length: 100 }).notNull().unique(),
		gemsAmount: integer('gems_amount').notNull(),
		usdAmount: integer('usd_amount').notNull(), // in cents
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		userIdIdx: index('gem_transactions_user_id_idx').on(table.userId)
	})
);

export const userInventory = pgTable(
	'user_inventory',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		itemType: shopItemTypeEnum('item_type').notNull(),
		itemKey: varchar('item_key', { length: 100 }).notNull(),
		purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		userItemUnique: unique('user_inventory_unique').on(table.userId, table.itemType, table.itemKey),
		userIdIdx: index('user_inventory_user_id_idx').on(table.userId)
	})
);

export const userAchievement = pgTable(
	'user_achievement',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		achievementId: varchar('achievement_id', { length: 50 }).notNull(),
		unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
		claimed: boolean('claimed').notNull().default(false)
	},
	(table) => ({
		userAchievementUnique: unique('user_achievement_unique').on(table.userId, table.achievementId),
		userIdIdx: index('user_achievement_user_id_idx').on(table.userId),
		achievementIdIdx: index('user_achievement_achievement_id_idx').on(table.achievementId)
	})
);

export const userBlock = pgTable(
	'user_block',
	{
		id: serial('id').primaryKey(),
		blockerId: integer('blocker_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		blockedId: integer('blocked_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		blockerBlockedUnique: unique('user_block_unique').on(table.blockerId, table.blockedId),
		blockerIdIdx: index('user_block_blocker_id_idx').on(table.blockerId),
		blockedIdIdx: index('user_block_blocked_id_idx').on(table.blockedId),
		noSelfBlock: check('no_self_block', sql`blocker_id != blocked_id`)
	})
);

export const profileReactionTypeEnum = pgEnum('profile_reaction_type', ['LIKE', 'DISLIKE']);

export const userFollow = pgTable(
	'user_follow',
	{
		id: serial('id').primaryKey(),
		followerId: integer('follower_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		followingId: integer('following_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		followerFollowingUnique: unique('user_follow_unique').on(table.followerId, table.followingId),
		followerIdIdx: index('user_follow_follower_id_idx').on(table.followerId),
		followingIdIdx: index('user_follow_following_id_idx').on(table.followingId),
		noSelfFollow: check('no_self_follow', sql`follower_id != following_id`)
	})
);

export const profileReaction = pgTable(
	'profile_reaction',
	{
		reactorUserId: integer('reactor_user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		targetUserId: integer('target_user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		reaction: profileReactionTypeEnum('reaction').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		pk: primaryKey({ columns: [table.reactorUserId, table.targetUserId] }),
		targetUserIdIdx: index('profile_reaction_target_user_id_idx').on(table.targetUserId),
		noSelfReaction: check('no_self_profile_reaction', sql`reactor_user_id != target_user_id`)
	})
);

export const adminActionEnum = pgEnum('admin_action', [
	'BAN',
	'UNBAN',
	'PROMO_CREATE',
	'PROMO_DELETE',
	'TOGGLE_ADMIN',
	'TOGGLE_DEVELOPER',
	'TOGGLE_BADGE'
]);

export const adminLog = pgTable(
	'admin_log',
	{
		id: serial('id').primaryKey(),
		adminId: integer('admin_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		action: adminActionEnum('action').notNull(),
		targetUserId: integer('target_user_id').references(() => user.id, { onDelete: 'set null' }),
		details: text('details'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		adminIdIdx: index('admin_log_admin_id_idx').on(table.adminId),
		actionIdx: index('admin_log_action_idx').on(table.action),
		createdAtIdx: index('admin_log_created_at_idx').on(table.createdAt)
	})
);

export const groups = pgTable(
	'groups',
	{
		id: serial('id').primaryKey(),
		name: varchar('name', { length: 50 }).notNull().unique(),
		description: varchar('description', { length: 500 }),
		icon: text('icon'),
		ownerId: integer('owner_id').references(() => user.id, { onDelete: 'set null' }),
		isPublic: boolean('is_public').notNull().default(true),
		treasuryBalance: decimal('treasury_balance', { precision: 30, scale: 8 })
			.notNull()
			.default('0.00000000'),
		memberCount: integer('member_count').notNull().default(1),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		ownerIdIdx: index('groups_owner_id_idx').on(table.ownerId),
		nameIdx: index('groups_name_idx').on(table.name)
	})
);

export const groupMember = pgTable(
	'group_member',
	{
		groupId: integer('group_id')
			.notNull()
			.references(() => groups.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		role: varchar('role', { length: 20 }).notNull().default('member'),
		joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		pk: primaryKey({ columns: [table.groupId, table.userId] }),
		groupIdIdx: index('group_member_group_id_idx').on(table.groupId),
		userIdIdx: index('group_member_user_id_idx').on(table.userId)
	})
);

export const groupJoinRequest = pgTable(
	'group_join_request',
	{
		id: serial('id').primaryKey(),
		groupId: integer('group_id')
			.notNull()
			.references(() => groups.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		uniqueReq: unique('group_join_request_unique').on(table.groupId, table.userId),
		groupIdIdx: index('group_join_request_group_id_idx').on(table.groupId)
	})
);

export const groupWallPost = pgTable(
	'group_wall_post',
	{
		id: serial('id').primaryKey(),
		groupId: integer('group_id')
			.notNull()
			.references(() => groups.id, { onDelete: 'cascade' }),
		userId: integer('user_id').references(() => user.id, { onDelete: 'set null' }),
		content: varchar('content', { length: 500 }).notNull(),
		isDeleted: boolean('is_deleted').notNull().default(false),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		groupIdIdx: index('group_wall_post_group_id_idx').on(table.groupId)
	})
);

export const groupTreasuryTx = pgTable(
	'group_treasury_tx',
	{
		id: serial('id').primaryKey(),
		groupId: integer('group_id')
			.notNull()
			.references(() => groups.id, { onDelete: 'cascade' }),
		userId: integer('user_id').references(() => user.id, { onDelete: 'set null' }),
		type: varchar('type', { length: 20 }).notNull(),
		amount: decimal('amount', { precision: 30, scale: 8 }).notNull(),
		note: varchar('note', { length: 200 }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		groupIdIdx: index('group_treasury_tx_group_id_idx').on(table.groupId)
	})
);

export const globalSetting = pgTable('global_setting', {
	key: varchar('key', { length: 100 }).primaryKey(),
	value: text('value').notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	updatedBy: integer('updated_by').references(() => user.id, { onDelete: 'set null' })
});

export const changelogEntry = pgTable(
	'changelog_entry',
	{
		id: serial('id').primaryKey(),
		title: varchar('title', { length: 200 }).notNull(),
		content: text('content').notNull(),
		tag: varchar('tag', { length: 50 }).default('update'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		createdBy: integer('created_by').references(() => user.id, { onDelete: 'set null' }),
		discordMessageId: varchar('discord_message_id', { length: 255 })
	},
	(table) => ({
		createdAtIdx: index('changelog_entry_created_at_idx').on(table.createdAt)
	})
);

export const lotteryStatusEnum = pgEnum('lottery_status', ['ACTIVE', 'DRAWN', 'ROLLED_OVER']);

export const lotteryDraw = pgTable(
	'lottery_draw',
	{
		id: serial('id').primaryKey(),
		drawDate: timestamp('draw_date', { withTimezone: true }).notNull(),
		prizePool: decimal('prize_pool', { precision: 30, scale: 8 }).notNull().default('0'),
		ticketRevenue: decimal('ticket_revenue', { precision: 30, scale: 8 }).notNull().default('0'),
		bankContribution: decimal('bank_contribution', { precision: 30, scale: 8 }).notNull().default('0'),
		donations: decimal('donations', { precision: 30, scale: 8 }).notNull().default('0'),
		rolloverAmount: decimal('rollover_amount', { precision: 30, scale: 8 }).notNull().default('0'),
		totalTickets: integer('total_tickets').notNull().default(0),
		status: lotteryStatusEnum('status').notNull().default('ACTIVE'),
		winnerId: integer('winner_id').references(() => user.id, { onDelete: 'set null' }),
		winnerPrize: decimal('winner_prize', { precision: 30, scale: 8 }),
		drawChance: decimal('draw_chance', { precision: 10, scale: 8 }).notNull().default('0.00100000'),
		drawnAt: timestamp('drawn_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		statusIdx: index('lottery_draw_status_idx').on(table.status),
		drawDateIdx: index('lottery_draw_date_idx').on(table.drawDate)
	})
);

export const lotteryTicket = pgTable(
	'lottery_ticket',
	{
		id: serial('id').primaryKey(),
		drawId: integer('draw_id').notNull().references(() => lotteryDraw.id, { onDelete: 'cascade' }),
		userId: integer('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		quantity: integer('quantity').notNull().default(1),
		purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		drawUserUnique: unique('lottery_ticket_draw_user_unique').on(table.drawId, table.userId),
		drawIdIdx: index('lottery_ticket_draw_id_idx').on(table.drawId),
		userIdIdx: index('lottery_ticket_user_id_idx').on(table.userId)
	})
);

export const weeklyLotteryDraw = pgTable(
	'weekly_lottery_draw',
	{
		id: serial('id').primaryKey(),
		drawDate: timestamp('draw_date', { withTimezone: true }).notNull(),
		prizePool: decimal('prize_pool', { precision: 30, scale: 8 }).notNull().default('0'),
		ticketRevenue: decimal('ticket_revenue', { precision: 30, scale: 8 }).notNull().default('0'),
		donations: decimal('donations', { precision: 30, scale: 8 }).notNull().default('0'),
		rolloverAmount: decimal('rollover_amount', { precision: 30, scale: 8 }).notNull().default('0'),
		totalTickets: integer('total_tickets').notNull().default(0),
		status: lotteryStatusEnum('status').notNull().default('ACTIVE'),
		drawnNumbers: varchar('drawn_numbers', { length: 50 }),
		jackpotWinnersCount: integer('jackpot_winners_count'),
		match5WinnersCount: integer('match5_winners_count'),
		match4WinnersCount: integer('match4_winners_count'),
		drawnAt: timestamp('drawn_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		wkStatusIdx: index('weekly_lottery_draw_status_idx').on(table.status),
		wkDateIdx: index('weekly_lottery_draw_date_idx').on(table.drawDate)
	})
);

export const weeklyLotteryTicket = pgTable(
	'weekly_lottery_ticket',
	{
		id: serial('id').primaryKey(),
		drawId: integer('draw_id')
			.notNull()
			.references(() => weeklyLotteryDraw.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		numbers: varchar('numbers', { length: 50 }).notNull(),
		matchCount: integer('match_count'),
		winnings: decimal('winnings', { precision: 30, scale: 8 }),
		purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		wkTicketDrawIdx: index('weekly_lottery_ticket_draw_id_idx').on(table.drawId),
		wkTicketUserIdx: index('weekly_lottery_ticket_user_id_idx').on(table.userId)
	})
);

// ---- Battlepass ----

export const battlepassSeason = pgTable('battlepass_season', {
	id: serial('id').primaryKey(),
	name: varchar('name', { length: 100 }).notNull(),
	description: text('description'),
	startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
	endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
	isActive: boolean('is_active').notNull().default(false),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const battlepassTier = pgTable(
	'battlepass_tier',
	{
		id: serial('id').primaryKey(),
		seasonId: integer('season_id').notNull().references(() => battlepassSeason.id, { onDelete: 'cascade' }),
		level: integer('level').notNull(),
		tier: varchar('tier', { length: 10 }).notNull().default('free'),
		taskDescription: varchar('task_description', { length: 200 }).notNull(),
		taskType: varchar('task_type', { length: 50 }).notNull(),
		taskTarget: integer('task_target').notNull().default(1),
		rewardType: varchar('reward_type', { length: 20 }).notNull(),
		rewardAmount: decimal('reward_amount', { precision: 30, scale: 8 }).notNull().default('0'),
		rewardLabel: varchar('reward_label', { length: 100 })
	},
	(table) => ({
		seasonLevelTierUnique: unique('battlepass_tier_season_level_tier_unique').on(table.seasonId, table.level, table.tier)
	})
);

export const battlepassProgress = pgTable(
	'battlepass_progress',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		seasonId: integer('season_id').notNull().references(() => battlepassSeason.id, { onDelete: 'cascade' }),
		level: integer('level').notNull().default(0),
		xp: integer('xp').notNull().default(0),
		claimedTiers: text('claimed_tiers').notNull().default('[]'),
		baselineTrades: integer('baseline_trades').notNull().default(0),
		baselineArcade: integer('baseline_arcade').notNull().default(0),
		baselineStreak: integer('baseline_streak').notNull().default(0)
	},
	(table) => ({
		userSeasonUnique: unique('battlepass_progress_unique').on(table.userId, table.seasonId),
		userIdIdx: index('battlepass_progress_user_id_idx').on(table.userId),
		seasonIdIdx: index('battlepass_progress_season_id_idx').on(table.seasonId)
	})
);

// ---- Quests ----

export const questDefinition = pgTable(
	'quest_definition',
	{
		id: serial('id').primaryKey(),
		period: varchar('period', { length: 10 }).notNull(),
		difficulty: varchar('difficulty', { length: 10 }).notNull(),
		title: varchar('title', { length: 100 }).notNull(),
		taskDescription: varchar('task_description', { length: 200 }).notNull(),
		taskType: varchar('task_type', { length: 50 }).notNull(),
		taskTarget: integer('task_target').notNull().default(1),
		rewardType: varchar('reward_type', { length: 20 }).notNull().default('cash'),
		rewardAmount: decimal('reward_amount', { precision: 30, scale: 8 }).notNull().default('0'),
		rewardLabel: varchar('reward_label', { length: 100 }),
		gemReward: integer('gem_reward').notNull().default(0),
		sortOrder: integer('sort_order').notNull().default(0),
		isActive: boolean('is_active').notNull().default(true)
	},
	(table) => ({
		periodDifficultySortUnique: unique('quest_definition_period_difficulty_sort_unique').on(
			table.period,
			table.difficulty,
			table.sortOrder
		)
	})
);

export const questProgress = pgTable(
	'quest_progress',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		questId: integer('quest_id').notNull().references(() => questDefinition.id, { onDelete: 'cascade' }),
		periodKey: varchar('period_key', { length: 24 }).notNull(),
		baselines: text('baselines').notNull().default('{}'),
		claimed: boolean('claimed').notNull().default(false),
		claimedAt: timestamp('claimed_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		userQuestPeriodUnique: unique('quest_progress_user_quest_period_unique').on(
			table.userId,
			table.questId,
			table.periodKey
		),
		userIdIdx: index('quest_progress_user_id_idx').on(table.userId),
		periodKeyIdx: index('quest_progress_period_key_idx').on(table.periodKey)
	})
);

// ---- Friends ----

export const friendship = pgTable(
	'friendship',
	{
		id: serial('id').primaryKey(),
		requesterId: integer('requester_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		addresseeId: integer('addressee_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		status: varchar('status', { length: 20 }).notNull().default('pending'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		friendshipUnique: unique('friendship_unique').on(table.requesterId, table.addresseeId),
		requesterIdx: index('friendship_requester_idx').on(table.requesterId),
		addresseeIdx: index('friendship_addressee_idx').on(table.addresseeId),
		statusIdx: index('friendship_status_idx').on(table.status),
		noSelfFriend: check('no_self_friend', sql`requester_id != addressee_id`)
	})
);

// ---- Direct Messages ----

export const directMessage = pgTable(
	'direct_message',
	{
		id: serial('id').primaryKey(),
		senderId: integer('sender_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		recipientId: integer('recipient_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		content: varchar('content', { length: 1000 }).notNull(),
		isRead: boolean('is_read').notNull().default(false),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		senderIdx: index('dm_sender_idx').on(table.senderId),
		recipientIdx: index('dm_recipient_idx').on(table.recipientId),
		conversationIdx: index('dm_conversation_idx').on(table.senderId, table.recipientId),
		createdAtIdx: index('dm_created_at_idx').on(table.createdAt)
	})
);

// ---- Chat Channels (DMs, Global chat, Admin chats) ----

export const chatChannel = pgTable(
	'chat_channel',
	{
		id: serial('id').primaryKey(),
		type: varchar('type', { length: 20 }).notNull().default('DIRECT'),
		user1Id: integer('user1_id').references(() => user.id, { onDelete: 'cascade' }),
		user2Id: integer('user2_id').references(() => user.id, { onDelete: 'cascade' }),
		ownerId: integer('owner_id').references(() => user.id, { onDelete: 'cascade' }),
		name: varchar('name', { length: 60 }),
		image: text('image'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		typeIdx: index('chat_channel_type_idx').on(table.type),
		usersIdx: index('chat_channel_users_idx').on(table.user1Id, table.user2Id)
	})
);

export const chatMessage = pgTable(
	'chat_message',
	{
		id: serial('id').primaryKey(),
		channelId: integer('channel_id')
			.notNull()
			.references(() => chatChannel.id, { onDelete: 'cascade' }),
		senderId: integer('sender_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
		content: varchar('content', { length: 2000 }).notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		channelCreatedIdx: index('chat_message_channel_created_idx').on(table.channelId, table.createdAt)
	})
);

// Group chat memberships (GROUP channels only). DIRECT channels keep user1Id/user2Id.
export const chatChannelMember = pgTable(
	'chat_channel_member',
	{
		channelId: integer('channel_id')
			.notNull()
			.references(() => chatChannel.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		pk: primaryKey({ columns: [table.channelId, table.userId] }),
		userIdIdx: index('chat_channel_member_user_idx').on(table.userId),
		memberChannelIdx: index('chat_channel_member_channel_idx').on(table.channelId)
	})
);

// Conversations a user chose to hide ("delete from history"). The channel and its
// messages stay intact; it is only filtered out of that user's chat list.
export const chatChannelHidden = pgTable(
	'chat_channel_hidden',
	{
		channelId: integer('channel_id')
			.notNull()
			.references(() => chatChannel.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		hiddenAt: timestamp('hidden_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		pk: primaryKey({ columns: [table.channelId, table.userId] }),
		userIdIdx: index('chat_channel_hidden_user_idx').on(table.userId),
		channelIdx: index('chat_channel_hidden_channel_idx').on(table.channelId)
	})
);

// ---- Coin Staking ----

export const coinStakingPool = pgTable(
	'coin_staking_pool',
	{
		id: serial('id').primaryKey(),
		coinId: integer('coin_id')
			.notNull()
			.unique()
			.references(() => coin.id, { onDelete: 'cascade' }),
		totalStaked: decimal('total_staked', { precision: 30, scale: 8 }).notNull().default('0'),
		distributionRate4h: decimal('distribution_rate_4h', { precision: 30, scale: 8 })
			.notNull()
			.default('0'),
		rewardPerShare: decimal('reward_per_share', { precision: 30, scale: 8 }).notNull().default('0'),
		lastEpochAt: timestamp('last_epoch_at', { withTimezone: true }).notNull().defaultNow()
	}
);

export const userStake = pgTable(
	'user_stake',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		coinId: integer('coin_id')
			.notNull()
			.references(() => coin.id, { onDelete: 'cascade' }),
		amount: decimal('amount', { precision: 30, scale: 8 }).notNull().default('0'),
		rewardDebt: decimal('reward_debt', { precision: 30, scale: 8 }).notNull().default('0'),
		claimableRewards: decimal('claimable_rewards', { precision: 30, scale: 8 })
			.notNull()
			.default('0'),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		userCoinUnique: unique('user_stake_user_coin_unique').on(table.userId, table.coinId)
	})
);

// ---- Push Notifications ----

export const pushSubscription = pgTable(
	'push_subscription',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		endpoint: text('endpoint').notNull(),
		p256dh: text('p256dh').notNull(),
		auth: text('auth').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		userIdIdx: index('push_subscription_user_id_idx').on(table.userId),
		endpointUnique: unique('push_subscription_endpoint_unique').on(table.endpoint)
	})
);

// ---- Ranked Seasons ----

export const season = pgTable(
	'season',
	{
		id: serial('id').primaryKey(),
		number: integer('number').notNull().unique(),
		name: varchar('name', { length: 80 }).notNull(),
		backgroundImage: varchar('background_image', { length: 2048 }),
		status: seasonStatusEnum('status').notNull().default('UPCOMING'),
		startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
		endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
		rankedStake: decimal('ranked_stake', { precision: 30, scale: 8 }).notNull(),
		endedAt: timestamp('ended_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		statusIdx: index('season_status_idx').on(table.status),
		endsAtIdx: index('season_ends_at_idx').on(table.endsAt)
	})
);

export const seasonParticipant = pgTable(
	'season_participant',
	{
		id: serial('id').primaryKey(),
		seasonId: integer('season_id')
			.notNull()
			.references(() => season.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
		prestigeAtEntry: integer('prestige_at_entry').notNull().default(0),
		scoreMultiplier: decimal('score_multiplier', { precision: 6, scale: 4 })
			.notNull()
			.default('1.0000'),
		startingStake: decimal('starting_stake', { precision: 30, scale: 8 }).notNull(),
		sacrificed: decimal('sacrificed', { precision: 30, scale: 8 }).notNull().default('0.00000000'),
		finalScore: decimal('final_score', { precision: 42, scale: 8 }),
		finalRank: integer('final_rank')
	},
	(table) => ({
		seasonUserUnique: unique('season_participant_unique').on(table.seasonId, table.userId),
		seasonIdIdx: index('season_participant_season_id_idx').on(table.seasonId),
		userIdIdx: index('season_participant_user_id_idx').on(table.userId)
	})
);

export const seasonTrophy = pgTable(
	'season_trophy',
	{
		id: serial('id').primaryKey(),
		seasonId: integer('season_id')
			.notNull()
			.references(() => season.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		rank: integer('rank').notNull(),
		tier: seasonTrophyTierEnum('tier').notNull(),
		score: decimal('score', { precision: 42, scale: 8 }).notNull(),
		awardedAt: timestamp('awarded_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => ({
		seasonUserUnique: unique('season_trophy_unique').on(table.seasonId, table.userId),
		userIdIdx: index('season_trophy_user_id_idx').on(table.userId),
		seasonIdIdx: index('season_trophy_season_id_idx').on(table.seasonId)
	})
);

export const userWatchlist = pgTable("user_watchlist", {
	userId: integer("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
	coinId: integer("coin_id").notNull().references(() => coin.id, { onDelete: "cascade" }),
	createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
	pk: primaryKey({ columns: [table.userId, table.coinId] }),
}));
