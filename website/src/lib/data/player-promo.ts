export const PLAYER_PROMO = {
	MIN_VALUE: 10,
	MAX_USES: 1000,
	MAX_ACTIVE_CODES: 10,
	/** How long a code can stay valid, in hours. */
	VALID_HOURS: [1, 24, 24 * 7, 24 * 30] as number[],
	DEFAULT_VALID_HOURS: 24 * 7
} as const;
