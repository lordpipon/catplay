export interface PromoCode {
	id: number;
	code: string;
	description?: string;
	rewardAmount: string;
	rewardType: 'BASE_CURRENCY' | 'GEMS';
	maxUses?: number;
	isSecret: boolean;
	isActive: boolean;
	expiresAt?: string;
	createdAt: string;
	createdBy?: number;
	usedCount?: number;
}

export interface PlayerPromoCode {
	id: number;
	code: string;
	rewardAmount: number;
	rewardType: 'BASE_CURRENCY' | 'COIN';
	coinSymbol: string | null;
	maxUses: number | null;
	isActive: boolean;
	createdAt: string;
	expiresAt: string | null;
	creator: string | null;
	usedCount: number;
}

export interface PromoCodeUse {
	id: number;
	flags: string;
	name: string;
	username: string;
	avatar: string;
}

export interface PromoCodeRedemption {
	id: number;
	userId: number;
	promoCodeId: number;
	rewardAmount: string;
	redeemedAt: string;
}
