<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { Button } from '$lib/components/ui/button';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { GiftIcon, Clock01Icon, Loading03Icon, Tick01Icon } from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { formatTimeRemaining } from '$lib/utils';
	import { haptic } from '$lib/stores/haptics';

	interface RewardStatus {
		canClaim: boolean;
		rewardAmount: number;
		baseReward: number;
		prestigeBonus?: number;
		prestigeLevel?: number;
		timeRemaining: number;
		nextClaimTime: string | null;
		totalRewardsClaimed: number;
		lastRewardClaim: string | null;
		loginStreak: number;
	}

	type ClaimState = 'idle' | 'loading' | 'success';

	let rewardStatus = $state<RewardStatus | null>(null);
	let claimState = $state<ClaimState>('idle');
	let error = $state<string | null>(null);

	let claimableAt = $state<number | null>(null);
	let now = $state(Date.now());
	let timeRemaining = $derived(claimableAt === null ? 0 : Math.max(0, claimableAt - now));

	$effect(() => {
		if ($USER_DATA) {
			fetchRewardStatus();
			const interval = setInterval(() => {
				now = Date.now();
				if (rewardStatus && !rewardStatus.canClaim && claimableAt !== null && now >= claimableAt) {
					claimableAt = null;
					fetchRewardStatus();
				}
			}, 15000);

			return () => clearInterval(interval);
		}
	});

	async function fetchRewardStatus() {
		try {
			const response = await fetch('/api/rewards/claim');
			if (response.ok) {
				const status: RewardStatus = await response.json();
				rewardStatus = status;
				now = Date.now();
				claimableAt = status.canClaim ? null : now + status.timeRemaining;
				error = null;
			} else {
				error = m.failed_to_fetch_reward_status();
			}
		} catch (err) {
			error = m.network_error();
			console.error('Error fetching reward status:', err);
		}
	}

	async function claimReward() {
		if (!rewardStatus?.canClaim || claimState === 'loading') return;

		claimState = 'loading';
		error = null;

		try {
			const response = await fetch('/api/rewards/claim', {
				method: 'POST'
			});

			if (response.ok) {
				const result = await response.json();
				claimState = 'success';

				haptic.trigger('success');

				const prestigeBonus = result.prestigeBonus || 0;
				const hasPrestigeBonus = prestigeBonus > 0;

				toast.success(m.daily_reward_claimed_rewardamount({ rewardAmount: formatCurrency(result.rewardAmount) }), {
					description: hasPrestigeBonus
						? m.base_basereward_prestige_bonus_prestigebonus_str({ baseReward: formatCurrency(result.baseReward), prestigeBonus: formatCurrency(prestigeBonus), loginStreak: rewardStatus.loginStreak })
						: rewardStatus.loginStreak > 0
							? m.login_streak_loginstreak_days({ loginStreak: rewardStatus.loginStreak })
							: undefined,
					action: {
						label: m.view_portfolio(),
						onClick: () => {
							goto('/portfolio');
						}
					}
				});

				if ($USER_DATA) {
					await fetchPortfolioSummary();
				}

				await fetchRewardStatus();

				setTimeout(() => {
					claimState = 'idle';
				}, 1000);
			} else {
				const errorData = await response.json();
				if (response.status === 429 && errorData.timeRemaining) {
					await fetchRewardStatus();

					const hours = Math.floor(errorData.timeRemaining / (60 * 60 * 1000));
					const minutes = Math.floor((errorData.timeRemaining % (60 * 60 * 1000)) / (60 * 1000));
					const timeText = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

					const streakDescription =
						rewardStatus?.loginStreak > 0
							? m.login_streak_loginstreak_days_next_reward({ loginStreak: rewardStatus.loginStreak, timeText })
							: m.next_reward_available_in_timetext_come({ timeText });

					toast.info(m.daily_reward_on_cooldown(), {
						description: streakDescription
					});
				} else {
					error = errorData.error || errorData.message || m.failed_to_claim_reward();
					toast.error(m.failed_to_claim_reward());
				}
			}
		} catch (err) {
			error = m.network_error();
			haptic.trigger('error');
			toast.error(m.network_error(), {
				description: m.please_check_your_connection_and_try()
			});
			console.error('Error claiming reward:', err);
		} finally {
			if (claimState !== 'success') {
				claimState = 'idle';
			}
		}
	}

	function formatCurrency(value: number): string {
		return value.toLocaleString('en-US', {
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		});
	}
</script>

<Button
	onclick={claimReward}
	disabled={claimState === 'loading' || !rewardStatus?.canClaim}
	class="daily-rewards-button"
	size="sm"
	variant={claimState === 'success' ? 'secondary' : rewardStatus?.canClaim ? 'default' : 'outline'}
>
	{#if !rewardStatus || claimState === 'loading'}
		<HugeiconsIcon icon={Loading03Icon} class="icon" />
		<span>{!rewardStatus ? m.loading() : m.claiming()}</span>
	{:else if claimState === 'success'}
		<HugeiconsIcon icon={Tick01Icon} class="" />
		<span>{m.claimed()}</span>
	{:else if rewardStatus.canClaim}
		<HugeiconsIcon icon={GiftIcon} class="" />
		<span>{m.claim_rewardamount({ rewardAmount: formatCurrency(rewardStatus.rewardAmount) })}</span>
	{:else}
		<HugeiconsIcon icon={Clock01Icon} class="" />
		<span>{m.next_in_timeremaining({ timeRemaining: formatTimeRemaining(timeRemaining) })}</span>
	{/if}
</Button>

<style>
	:global(.daily-rewards-button) {
		width: 100%;
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 300ms;
	}
</style>
