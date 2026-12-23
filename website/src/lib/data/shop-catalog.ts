export type Rarity = 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface NameColorItem {
	key: string;
	label: string;
	rarity: Rarity;
	price: number; // gems
	classes: string;
	style?: string;
	/** Crates only drop this color for players with active VIP. */
	vip?: boolean;
}

export const RARITY_LABEL: Record<Rarity, string> = {
	uncommon: 'Uncommon',
	rare: 'Rare',
	epic: 'Epic',
	legendary: 'Legendary',
	mythic: 'Mythic'
};

export const RARITY_CLASS: Record<Rarity, string> = {
	uncommon: 'rarity-uncommon',
	rare: 'rarity-rare',
	epic: 'rarity-epic',
	legendary: 'rarity-legendary',
	mythic: 'rarity-mythic'
};

export const NAME_COLOR_CATALOG: NameColorItem[] = [
	// Uncommon
	{
		key: 'green',
		label: 'Green Candle',
		rarity: 'uncommon',
		price: 300,
		classes: '', style: 'color: #16a34a'
	},
	{ key: 'blue', label: 'Blue Chip', rarity: 'uncommon', price: 300, classes: '', style: 'color: #3b82f6' },
	{
		key: 'orange',
		label: 'Orange Peel',
		rarity: 'uncommon',
		price: 400,
		classes: '', style: 'color: #ea7b1c'
	},
	// Rare
	{ key: 'purple', label: 'Purple Haze', rarity: 'rare', price: 700, classes: '', style: 'color: #a855f7' },
	{ key: 'red', label: 'Red Alert', rarity: 'rare', price: 700, classes: '', style: 'color: #ef4444' },
	{
		key: 'white',
		label: 'Default Color',
		rarity: 'rare',
		price: 700,
		style: 'color: var(--foreground)',
		classes: ''
	},
	// Epic
	{ key: 'gold', label: 'Gold Rush', rarity: 'epic', price: 1400, classes: '', style: 'color: #ca8a04' },
	{
		key: 'fire',
		label: 'Degen Fire',
		rarity: 'epic',
		price: 1800,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #f97316, #ef4444, #f59e0b)'
	},
	{
		key: 'ocean',
		label: 'Ocean Wave',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #06b6d4, #3b82f6, #8b5cf6)'
	},
	// Legendary
	{
		key: 'rainbow',
		label: 'Rainbow Baby',
		vip: true,
		rarity: 'legendary',
		price: 4500,
		classes: 'name-gradient name-gradient-rainbow',
		style:
			'background-image: linear-gradient(90deg, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #8b5cf6, #ec4899)'
	},
	{
		key: 'diamond',
		label: 'Diamond Hands',
		vip: true,
		rarity: 'legendary',
		price: 5000,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #e2e8f0, #67e8f9, #c084fc, #e2e8f0)'
	},
	{
		key: 'coffee',
		label: 'Coffee Grind',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #5B3A29, #3E2723, #A0785A)'
	},
	{
		key: 'sigma',
		label: 'Purple Sigma',
		vip: true,
		rarity: 'legendary',
		price: 6000,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #4B0082, #9966CC, #B026FF)'
	},
	{
		key: 'face',
		label: 'Face Dev',
		rarity: 'legendary',
		price: 6500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #000000, #ffffff)'
	},
	{
		key: 'pink',
		label: 'Pink Candle', // if you found this comment, please add a better name :D
		rarity: 'legendary',
		price: 7000,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #ff6999, #ffabab, #ff6999)'
	},

	// Mythic

	{
		key: 'green_glow',
		label: 'Green Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #16a34a; text-shadow: 0px 0px 10px #16a34a;'
	},
	{
		key: 'red_glow',
		label: 'Red Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #ef4444; text-shadow: 0px 0px 10px #ef4444;'
	},
	{
		key: 'blue_glow',
		label: 'Blue Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #3b82f6; text-shadow: 0px 0px 10px #3b82f6;'
	},
	{
		key: 'yellow_glow',
		label: 'Yellow Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #ca8a04; text-shadow: 0px 0px 10px #ca8a04;'
	},
	{
		key: 'purple_glow',
		label: 'Purple Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #a855f7; text-shadow: 0px 0px 10px #a855f7;'
	},
	{
		key: 'pink_glow',
		label: 'Pink Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #ffabab; text-shadow: 0px 0px 10px #ec4899;'
	},
	{
		key: 'orange_glow',
		label: 'Orange Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #ea7b1c; text-shadow: 0px 0px 10px #ea7b1c;'
	},
	{
		key: 'mint_glow',
		label: 'Mint Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #10b981; text-shadow: 0px 0px 10px #10b981;'
	},
	{
		key: 'cyan_glow',
		label: 'Cyan Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #0ea5c6; text-shadow: 0px 0px 10px #0ea5c6;'
	},
	{
		key: 'silver_glow',
		label: 'Silver Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #64748b; text-shadow: 0px 0px 10px #64748b;'
	},
	{
		key: 'coffee_glow',
		label: 'Coffee Light',
		rarity: 'mythic',
		price: 7000,
		classes: 'name-gradient name-gradient-shimmer',
		style:
			'background-image: linear-gradient(135deg, #5B3A29, #3E2723, #A0785A); text-shadow: 0px 0px 10px #3E2723;'
	},
	{
		key: 'face_glow',
		label: 'Face Light',
		rarity: 'mythic',
		price: 7000,
		classes: 'name-gradient name-gradient-shimmer',
		style:
			'background-image: linear-gradient(135deg, #000000, #ffffff); text-shadow: 0px 0px 6px #000;'
	},
	{
		key: 'default_glow',
		label: 'Default Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'text-shadow: 0px 0px 10px var(--foreground);'
	},
	{
		key: 'tangerine',
		label: 'Tangerine',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #e8731a'
	},
	{
		key: 'mustard',
		label: 'Mustard',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #b98a10'
	},
	{
		key: 'moss',
		label: 'Moss',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #6b8e23'
	},
	{
		key: 'fern',
		label: 'Fern',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #3f9b4f'
	},
	{
		key: 'teal',
		label: 'Teal Deal',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #0d9488'
	},
	{
		key: 'sky',
		label: 'Clear Sky',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #2f8fd8'
	},
	{
		key: 'denim',
		label: 'Denim',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #4a6fa5'
	},
	{
		key: 'lavender',
		label: 'Lavender',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #9478d8'
	},
	{
		key: 'plum',
		label: 'Plum',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #a0528f'
	},
	{
		key: 'rose',
		label: 'Rose',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #db5a7f'
	},
	{
		key: 'brick',
		label: 'Brick',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #b8513a'
	},
	{
		key: 'clay',
		label: 'Clay',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #b06f4a'
	},
	{
		key: 'sand',
		label: 'Litter Box',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #a58a55'
	},
	{
		key: 'pewter',
		label: 'Pewter',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #7a8794'
	},
	{
		key: 'sage',
		label: 'Sage',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #7c9a74'
	},
	{
		key: 'slate',
		label: 'Slate',
		rarity: 'uncommon',
		price: 350,
		classes: '',
		style: 'color: #6b7a99'
	},
	{
		key: 'cobalt',
		label: 'Cobalt',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #3b6cf0'
	},
	{
		key: 'indigo',
		label: 'Indigo Night',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #6366f1'
	},
	{
		key: 'violet',
		label: 'Ultraviolet',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #8b5cf6'
	},
	{
		key: 'magenta',
		label: 'Magenta',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #d033b8'
	},
	{
		key: 'fuchsia',
		label: 'Hot Fuchsia',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #e0359a'
	},
	{
		key: 'crimson',
		label: 'Crimson',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #dc2645'
	},
	{
		key: 'vermilion',
		label: 'Vermilion',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #e8482c'
	},
	{
		key: 'amber',
		label: 'Amber Alert',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #d18406'
	},
	{
		key: 'lime',
		label: 'Lime Twist',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #6aa312'
	},
	{
		key: 'jade',
		label: 'Jade',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #0aa372'
	},
	{
		key: 'lagoon',
		label: 'Lagoon',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #0a9cab'
	},
	{
		key: 'azure',
		label: 'Azure',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #1291e6'
	},
	{
		key: 'orchid',
		label: 'Orchid',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #b45fd4'
	},
	{
		key: 'salmon',
		label: 'Raw Salmon',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #ee7564'
	},
	{
		key: 'tuna',
		label: 'Tuna Can',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #c26a78'
	},
	{
		key: 'catnip',
		label: 'Catnip',
		rarity: 'rare',
		price: 700,
		classes: '',
		style: 'color: #5aa65a'
	},
	{
		key: 'sunset',
		label: 'Sunset',
		vip: true,
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #f97316, #ec4899)'
	},
	{
		key: 'aurora',
		label: 'Aurora',
		vip: true,
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #10b981, #6366f1)'
	},
	{
		key: 'peach',
		label: 'Peach Fuzz',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #fb8a5c, #e8618c)'
	},
	{
		key: 'grape',
		label: 'Grape Soda',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #7c3aed, #c026d3)'
	},
	{
		key: 'mojito',
		label: 'Mojito',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #65a30d, #14b8a6)'
	},
	{
		key: 'lagoon_dusk',
		label: 'Blue Lagoon',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #0ea5e9, #0d9488)'
	},
	{
		key: 'cherry',
		label: 'Cherry Cola',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #be123c, #92400e)'
	},
	{
		key: 'honey',
		label: 'Honey Pot',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #d97706, #ca8a04)'
	},
	{
		key: 'berry',
		label: 'Berry Mix',
		vip: true,
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #db2777, #4f46e5)'
	},
	{
		key: 'toxic',
		label: 'Toxic Asset',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #65a30d, #ca8a04)'
	},
	{
		key: 'steel',
		label: 'Cold Steel',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #64748b, #0ea5e9)'
	},
	{
		key: 'flamingo',
		label: 'Flamingo',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #ec4899, #f97066)'
	},
	{
		key: 'forest',
		label: 'Deep Forest',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #15803d, #65a30d)'
	},
	{
		key: 'dusk',
		label: 'Dusk',
		vip: true,
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #6366f1, #ea7b1c)'
	},
	{
		key: 'bubblegum',
		label: 'Bubblegum',
		vip: true,
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #ec4899, #a855f7)'
	},
	{
		key: 'copper',
		label: 'Copper Wire',
		rarity: 'epic',
		price: 1600,
		classes: 'name-gradient',
		style: 'background-image: linear-gradient(90deg, #b45309, #dc6b4a)'
	},
	{
		key: 'tabby',
		label: 'Tabby Cat',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #b45309, #f0a050, #92400e)'
	},
	{
		key: 'siamese',
		label: 'Siamese',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #a58a6a, #5b4636, #8aa4c8)'
	},
	{
		key: 'calico',
		label: 'Calico',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #ea7b1c, #8a5a3c, #c9a27a)'
	},
	{
		key: 'galaxy',
		label: 'Galaxy Brain',
		vip: true,
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #4f46e5, #c026d3, #0ea5e9)'
	},
	{
		key: 'lava',
		label: 'Lava Flow',
		vip: true,
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #b91c1c, #f97316, #dc2626)'
	},
	{
		key: 'glacier',
		label: 'Glacier',
		vip: true,
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #38bdf8, #6b93c4, #22b8cf)'
	},
	{
		key: 'northern',
		label: 'Northern Lights',
		vip: true,
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #22c55e, #06b6d4, #a855f7)'
	},
	{
		key: 'candy',
		label: 'Candy Cane',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #ef4444, #f59bab, #ef4444)'
	},
	{
		key: 'bull',
		label: 'Bull Run',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #15803d, #4ade80, #16a34a)'
	},
	{
		key: 'bear',
		label: 'Bear Market',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #991b1b, #f87171, #b91c1c)'
	},
	{
		key: 'midas',
		label: 'Midas Touch',
		vip: true,
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #a16207, #e5b93c, #a16207)'
	},
	{
		key: 'vapor',
		label: 'Vaporwave',
		vip: true,
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #e0509a, #8b5cf6, #22b8cf)'
	},
	{
		key: 'oil',
		label: 'Oil Slick',
		vip: true,
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #0f766e, #7c3aed, #be185d)'
	},
	{
		key: 'cosmic',
		label: 'Cosmic Latte',
		rarity: 'legendary',
		price: 5500,
		classes: 'name-gradient name-gradient-shimmer',
		style: 'background-image: linear-gradient(135deg, #c08a4e, #e0a8a0, #9a7bc8)'
	},
	{
		key: 'nebula_glow',
		label: 'Nebula Light',
		vip: true,
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #8b5cf6; text-shadow: 0px 0px 10px #8b5cf6'
	},
	{
		key: 'toxic_glow',
		label: 'Toxic Light',
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #65a30d; text-shadow: 0px 0px 10px #65a30d'
	},
	{
		key: 'blood_glow',
		label: 'Blood Light',
		vip: true,
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #be123c; text-shadow: 0px 0px 10px #be123c'
	},
	{
		key: 'ice_glow',
		label: 'Ice Light',
		vip: true,
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #38a8dc; text-shadow: 0px 0px 10px #38a8dc'
	},
	{
		key: 'sunset_glow',
		label: 'Sunset Light',
		vip: true,
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #f0693c; text-shadow: 0px 0px 10px #f0693c'
	},
	{
		key: 'gold_glow',
		label: 'Gold Light',
		vip: true,
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #c8920a; text-shadow: 0px 0px 10px #c8920a'
	},
	{
		key: 'jade_glow',
		label: 'Jade Light',
		vip: true,
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #0d9488; text-shadow: 0px 0px 10px #0d9488'
	},
	{
		key: 'rose_glow',
		label: 'Rose Light',
		vip: true,
		rarity: 'mythic',
		price: 7000,
		classes: '',
		style: 'color: #e0457b; text-shadow: 0px 0px 10px #e0457b'
	}
];

export type CrateTierId = 'standard' | 'premium' | 'legendary' | 'mythic';

export interface CrateTier {
	id: CrateTierId;
	label: string;
	description: string;
	cost: number;
	accent: string;
	sprite: { idle: string; open: string };
	rewards: CrateRewardTier[];
}

export interface CrateRewardTier {
	weight: number;
	type: 'buss' | 'color';
	min: number;
	max: number;
	rarity: Rarity | null;
	label: string;
}

export const CRATE_TIERS: Record<CrateTierId, CrateTier> = {
	standard: {
		id: 'standard',
		label: 'Small Crate',
		description: 'Common rewards with a chance at uncommon colors.',
		cost: 150,
		accent: '#a0724a',
		sprite: { idle: '/chests/chest1_idle.png', open: '/chests/chest1_open.png' },
		rewards: [
			{ weight: 40, type: 'buss', min: 250, max: 2000, rarity: null, label: '$250–2,000' },
			{ weight: 25, type: 'buss', min: 2000, max: 5000, rarity: null, label: '$2,000–5,000' },
			{
				weight: 25,
				type: 'color',
				min: 100,
				max: 100,
				rarity: 'uncommon',
				label: 'Uncommon color + $100'
			},
			{ weight: 10, type: 'color', min: 250, max: 250, rarity: 'rare', label: 'Rare color + $250' }
		]
	},
	premium: {
		id: 'premium',
		label: 'Fatass Crate',
		description: 'Better odds for rare and epic colors.',
		cost: 400,
		accent: '#5b8dd9',
		sprite: { idle: '/chests/chest2_idle.png', open: '/chests/chest2_open.png' },
		rewards: [
			{ weight: 25, type: 'buss', min: 1000, max: 5000, rarity: null, label: '$1,000–5,000' },
			{ weight: 15, type: 'buss', min: 5000, max: 15000, rarity: null, label: '$5,000–15,000' },
			{ weight: 30, type: 'color', min: 500, max: 500, rarity: 'rare', label: 'Rare color + $500' },
			{
				weight: 22,
				type: 'color',
				min: 1500,
				max: 1500,
				rarity: 'epic',
				label: 'Epic color + $1,500'
			},
			{
				weight: 8,
				type: 'color',
				min: 5000,
				max: 5000,
				rarity: 'legendary',
				label: 'Legendary color + $5,000'
			}
		]
	},
	legendary: {
		id: 'legendary',
		label: 'Motion Crate',
		description: 'High chance of rare+ colors. Best legendary odds.',
		cost: 1000,
		accent: '#e5a63b',
		sprite: { idle: '/chests/chest3_idle.png', open: '/chests/chest3_open.png' },
		rewards: [
			{ weight: 15, type: 'buss', min: 5000, max: 25000, rarity: null, label: '$5,000–25,000' },
			{
				weight: 30,
				type: 'color',
				min: 1000,
				max: 1000,
				rarity: 'rare',
				label: 'Rare color + $1,000'
			},
			{
				weight: 30,
				type: 'color',
				min: 2500,
				max: 2500,
				rarity: 'epic',
				label: 'Epic color + $2,500'
			},
			{
				weight: 24,
				type: 'color',
				min: 10000,
				max: 10000,
				rarity: 'legendary',
				label: 'Legendary color + $10,000'
			},
			{
				weight: 1,
				type: 'color',
				min: 20000,
				max: 20000,
				rarity: 'mythic',
				label: 'Mythic color + $20,000'
			}
		]
	},
	mythic: {
		id: 'mythic',
		label: 'Auraful Crate',
		description: 'The ultimate crate. Very high chance of epic+ colors.',
		cost: 2500,
		accent: '#c24adb',
		sprite: { idle: '/chests/chest4_idle.png', open: '/chests/chest4_open.png' },
		rewards: [
			{ weight: 10, type: 'buss', min: 15000, max: 75000, rarity: null, label: '$15,000–75,000' },
			{
				weight: 35,
				type: 'color',
				min: 5000,
				max: 5000,
				rarity: 'epic',
				label: 'Epic color + $5,000'
			},
			{
				weight: 40,
				type: 'color',
				min: 20000,
				max: 20000,
				rarity: 'legendary',
				label: 'Legendary color + $20,000'
			},
			{
				weight: 15,
				type: 'color',
				min: 40000,
				max: 40000,
				rarity: 'mythic',
				label: 'Mythic color + $40,000'
			}
		]
	}
};

export const CRATE_COST = CRATE_TIERS.standard.cost;

export function getColorByKey(key: string): NameColorItem | undefined {
	return NAME_COLOR_CATALOG.find((c) => c.key === key);
}
