import { and, eq, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { globalSetting, user, userInventory } from '$lib/server/db/schema';
import { CRATE_TIERS, NAME_COLOR_CATALOG } from '$lib/data/shop-catalog';
import { hasFlag } from '$lib/data/flags';
import type { CrateRewardTier, CrateTierId, Rarity } from '$lib/data/shop-catalog';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type CrateReward = {
	type: 'buss' | 'color';
	bussAmount: number;
	colorKey?: string | null;
	colorLabel?: string | null;
	colorRarity?: Rarity | null;
	alreadyOwned?: boolean;
};

function roll(rewards: CrateRewardTier[]): CrateRewardTier {
	let left = Math.random() * rewards.reduce((sum, r) => sum + r.weight, 0);
	for (const reward of rewards) {
		left -= reward.weight;
		if (left < 0) return reward;
	}
	return rewards[0];
}

/** The VIP flag is only cleared lazily, so the expiry date has to be checked too. */
export async function hasActiveVip(tx: Tx | typeof db, userId: number) {
	const [account] = await tx.select({ flags: user.flags }).from(user).where(eq(user.id, userId));
	if (!hasFlag(account?.flags, 'IS_VIP')) return false;

	const [expiry] = await tx
		.select({ value: globalSetting.value })
		.from(globalSetting)
		.where(eq(globalSetting.key, `vip_expires_${userId}`));
	if (expiry?.value) return expiry.value === 'permanent' || new Date(expiry.value) > new Date();
	return hasFlag(account.flags, 'IS_ADMIN', 'IS_HEAD_ADMIN');
}

function pickColor(rarity: Rarity, owned: Set<string>, isVip: boolean) {
	const order: Rarity[] = [rarity, 'epic', 'rare', 'legendary', 'uncommon', 'mythic'];
	for (const candidate of order) {
		const pool = NAME_COLOR_CATALOG.filter(
			(c) => c.rarity === candidate && !owned.has(c.key) && (isVip || !c.vip)
		);
		if (pool.length > 0) return pool[Math.floor(Math.random() * pool.length)];
	}
	return null;
}

/** Rolls a crate and pays it out. The caller must hold the user's row lock and charge for it. */
export async function openCrate(tx: Tx, userId: number, tierId: CrateTierId): Promise<CrateReward> {
	const won = roll(CRATE_TIERS[tierId].rewards);
	const amount = Number((Math.random() * (won.max - won.min) + won.min).toFixed(2));
	let reward: CrateReward = { type: 'buss', bussAmount: amount };

	if (won.type === 'color') {
		const items = await tx
			.select({ key: userInventory.itemKey })
			.from(userInventory)
			.where(and(eq(userInventory.userId, userId), eq(userInventory.itemType, 'namecolor')));
		const color = pickColor(won.rarity!, new Set(items.map((i) => i.key)), await hasActiveVip(tx, userId));
		if (color) {
			await tx
				.insert(userInventory)
				.values({ userId, itemType: 'namecolor', itemKey: color.key })
				.onConflictDoNothing();
		}
		reward = {
			type: 'color',
			colorKey: color?.key ?? null,
			colorLabel: color?.label ?? null,
			colorRarity: color?.rarity ?? won.rarity,
			bussAmount: amount,
			alreadyOwned: !color
		};
	}

	await tx
		.update(user)
		.set({
			baseCurrencyBalance: sql`${user.baseCurrencyBalance} + ${amount}`,
			cratesOpened: sql`${user.cratesOpened} + 1`,
			updatedAt: new Date()
		})
		.where(eq(user.id, userId));

	return reward;
}
