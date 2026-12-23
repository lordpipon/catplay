<script lang="ts">
	import { handleChartKey } from '$lib/utils/keyboard';
	import { m } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import * as Card from '$lib/components/ui/card';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Badge } from '$lib/components/ui/badge';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Separator } from '$lib/components/ui/separator';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Loading03Icon,
		ChartColumnIcon,
		MessageQuestionIcon,
		Tick01Icon,
		Cancel01Icon
	} from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import { PORTFOLIO_SUMMARY, fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { toast } from 'svelte-sonner';
	import { onMount } from 'svelte';
	import { formatDateWithYear, getPublicUrl, formatTimeUntil } from '$lib/utils';
	import { createChart, ColorType, type IChartApi, LineSeries } from 'lightweight-charts';
	import HopiumQuestionSkeleton from '$lib/components/self/skeletons/HopiumQuestionSkeleton.svelte';
	import { haptic } from '$lib/stores/haptics';
	import { mode } from 'mode-watcher';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';

	const { data } = $props();
	let question = $state(data.question);
	let loading = $state(false);
	let probabilityData = $state(data.probabilityData);

	// Betting form
	let betSide = $state<boolean>(true);
	let placingBet = $state(false);
	let customBetAmount = $state('');
	let predictionCard = $state<HTMLElement | null>(null);
	let predictionCardVisible = $state(false);

	$effect(() => {
		if (!predictionCard) return;
		const observer = new IntersectionObserver(
			([entry]) => (predictionCardVisible = entry.isIntersecting),
			{ threshold: 0.4 }
		);
		observer.observe(predictionCard);
		return () => observer.disconnect();
	});

	function pickSide(side: boolean) {
		haptic.trigger('selection');
		betSide = side;
		predictionCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	let shouldSignIn = $state(false);

	let userBalance = $derived($PORTFOLIO_SUMMARY ? $PORTFOLIO_SUMMARY.baseCurrencyBalance : 0);
	let questionId = $derived(data.questionId);

	$effect(() => {
		question = data.question;
		probabilityData = data.probabilityData;
	});

	// Chart related
	let chartContainer = $state<HTMLDivElement>();
	let chart: IChartApi | null = null;
	let lineSeries: any = null;

	onMount(() => {
		if ($USER_DATA) {
			fetchPortfolioSummary();
		}
	});

	async function fetchQuestion() {
		try {
			const response = await fetch(`/api/hopium/questions/${questionId}`);
			if (response.ok) {
				const result = await response.json();
				question = result.question || result;
				probabilityData = result.probabilityHistory || [];
			} else if (response.status === 404) {
				toast.error(m.question_not_found());
				goto('/hopium');
			} else {
				toast.error(m.failed_to_load_question());
			}
		} catch (e) {
			console.error('Failed to fetch question:', e);
			toast.error(m.failed_to_load_question());
		}
	}

	async function placeBet() {
		if (placingBet) return;
		if (!question || !customBetAmount || Number(customBetAmount) <= 0) {
			toast.error(m.please_enter_a_valid_amount());
			return;
		}
		if (Number(customBetAmount) > userBalance) {
			toast.error(m.insufficient_funds());
			return;
		}

		placingBet = true;
		try {
			const response = await fetch(`/api/hopium/questions/${question.id}/bet`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					side: betSide,
					amount: Number(customBetAmount)
				})
			});

			const result = await response.json();
			if (response.ok) {
				haptic.trigger('success');
				toast.success(
					m.prediction_placed_potential_winnings_potentialwi({ potentialWinnings: result.bet.potentialWinnings.toFixed(2) })
				);
				customBetAmount = '';
				fetchQuestion();
				fetchPortfolioSummary();
			} else {
				haptic.trigger('error');
				toast.error(translateText(result.error || m.failed_to_place_prediction()));
			}
		} catch (e) {
			toast.error(m.network_error());
		} finally {
			placingBet = false;
		}
	}

	$effect(() => {
		if (chart && probabilityData.length > 0) {
			chart.remove();
			chart = null;
		}

		const container = chartContainer;
		const gridColor = mode.current !== 'light' ? '#2b241e' : '#efe6d8';

		if (container && probabilityData.length > 0 && question) {
			chart = createChart(container, {
				layout: {
					textColor: '#7d8482',
					background: { type: ColorType.Solid, color: 'transparent' },
					attributionLogo: false
				},
				grid: {
					vertLines: { color: gridColor },
					horzLines: { color: gridColor }
				},
				rightPriceScale: {
					borderVisible: false,
					scaleMargins: { top: 0.1, bottom: 0.1 },
					alignLabels: true,
					entireTextOnly: false,
					visible: true
				},
				timeScale: {
					borderVisible: false,
					timeVisible: true,
					rightOffset: 5
				},
				// Let vertical swipes over the chart scroll the page on touch screens
				handleScroll: { vertTouchDrag: false },
				crosshair: {
					mode: 1,
					vertLine: { color: '#878d8b', width: 1, style: 2, visible: true, labelVisible: true },
					horzLine: { color: '#878d8b', width: 1, style: 2, visible: true, labelVisible: true }
				}
			});

			lineSeries = chart.addSeries(LineSeries, {
				color: mode.current !== 'light' ? '#f0a050' : '#b85a14',
				lineWidth: 3,
				priceFormat: {
					type: 'custom',
					formatter: (price: number) => `${price.toFixed(1)}%`
				}
			});

			const byTime = new Map<number, (typeof probabilityData)[number]>();
			for (const point of probabilityData) byTime.set(Number(point.time), point);
			lineSeries.setData([...byTime.values()].sort((a, b) => Number(a.time) - Number(b.time)));
			chart.timeScale().fitContent();

			const handleResize = () => chart?.applyOptions({ width: container.clientWidth });
			const resizeObserver = new ResizeObserver(handleResize);
			resizeObserver.observe(container);
			handleResize();

			return () => {
				resizeObserver.disconnect();
				if (chart) {
					chart.remove();
					chart = null;
				}
			};
		}
	});

	let estimatedYesPayout = $derived(
		!question?.userBets?.yesAmount || question.userBets.yesAmount <= 0
			? 0
			: question.userBets.estimatedYesWinnings || 0
	);

	let estimatedNoPayout = $derived(
		!question?.userBets?.noAmount || question.userBets.noAmount <= 0
			? 0
			: question.userBets.estimatedNoWinnings || 0
	);

	let estimatedWin = $derived(
		(() => {
			const amount = Number(customBetAmount);
			if (!amount || amount <= 0 || !question) return 0;

			const totalPool = question.yesAmount + question.noAmount + amount;
			const relevantPool = betSide ? question.yesAmount + amount : question.noAmount + amount;

			return relevantPool > 0 ? (totalPool / relevantPool) * amount : 0;
		})()
	);
</script>

<SEO
	title={question
		? m.question_hopium_catplay({ question: question.question })
		: m.loading_question_hopium_catplay()}
	description={question
		? `Predict "${question.question}" in Catplay's AI-powered prediction market. Current odds: ${question.yesPercentage.toFixed(1)}% YES, ${question.noPercentage.toFixed(1)}% NO. Total volume: $${question.totalAmount.toFixed(2)}.`
		: 'AI-powered prediction market question in the Catplay simulation game.'}
	keywords="AI prediction market question, virtual prediction, cryptocurrency prediction game, yes no prediction, forecasting simulation"
/>

<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page">
	{#if loading}
		<HopiumQuestionSkeleton />
	{:else if !question}
		<div class="center">
			<div class="part-2">
				<h3 class="title-3">{m.question_not_found()}</h3>
				<p class="note-3">
					{m.this_question_may_have_been_removed()}
				</p>
			</div>
		</div>
	{:else}
		<div class="inline-box-9">
			<div class="spaced-5">
				<HugeiconsIcon icon={MessageQuestionIcon} class="hopium-id-icon" />
			</div>
			<div class="sized">
				<h1 class="title-4">{question.question}</h1>
				{#if question.status === 'ACTIVE'}
					<p class="note-6">
						{formatTimeUntil(question.resolutionDate).startsWith('Ended')
							? m.resolving()
							: m.ends_in_resolutiondate({ resolutionDate: formatTimeUntil(question.resolutionDate) })}
					</p>
				{/if}

				{#if question.status === 'RESOLVED'}
					<Badge variant={question.aiResolution ? 'success' : 'destructive'}>
						{#if question.aiResolution}
							<HugeiconsIcon icon={Tick01Icon} class="" />
							{m.resolved_yes()}
						{:else}
							<HugeiconsIcon icon={Cancel01Icon} class="" />
							{m.resolved_no()}
						{/if}
					</Badge>
				{:else if question.status === 'CANCELLED'}
					<Badge variant="outline" class="hopium-id-badge-2">
						<HugeiconsIcon icon={Cancel01Icon} class="" />
						{m.skip_2()}
					</Badge>
				{/if}
			</div>
		</div>

		<div class="inline-box-10">
			<span>{m.created_by()}</span>

			<HoverCard.Root>
				<HoverCard.Trigger
					class="hopium-id-hover-card-trigger"
					href="/user/{question.creator.username}"
				>
					<Avatar.Root class="icon-16">
						<Avatar.Image
							src={getPublicUrl(question.creator.image)}
							alt={question.creator.username}
						/>
						<Avatar.Fallback>{question.creator.username.charAt(0)}</Avatar.Fallback>
					</Avatar.Root>
					<span
						><UserName name={question.creator.name} nameColor={question.creator.nameColor} username={question.creator.username} /> (@{question
							.creator.username})</span
					>
				</HoverCard.Trigger>
				<HoverCard.Content class="hover-card-content" side="bottom" sideOffset={3}>
					<UserProfilePreview userId={question.creator.id} />
				</HoverCard.Content>
			</HoverCard.Root>
		</div>

		<div class="grid-box-5">
			<div class="grid-box-6">
				<div class="part-7">
					<Card.Root>
						<Card.Header>
							<div class="bar">
								<Card.Title class="inline-box-2">
									{m.chart()}
								</Card.Title>

								<div class="part-4">
									<div class="figure-4">
										{question.yesPercentage.toFixed(1)}%
									</div>
									<div class="note-8">{m.yes_chance()}</div>
								</div>
							</div>
						</Card.Header>
						<Card.Content>
							{#if probabilityData.length === 0}
								<div
									class="center-3"
								>
									<div class="part-2">
										<HugeiconsIcon
											icon={ChartColumnIcon}
											class="hopium-id-icon-48"
										/>
										<p class="note">
											{m.chart_will_appear_after_first_prediction()}
										</p>
									</div>
								</div>
							{:else}
								<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
								<div
									class="sized-3"
									bind:this={chartContainer}
									role="application"
									tabindex="0"
									aria-label={m.chart()}
									onkeydown={(event) => handleChartKey(event, chart)}
								></div>
							{/if}
						</Card.Content>
					</Card.Root>
				</div>

				<div class="hopium-id-stack">
					<Card.Root bind:ref={predictionCard}>
						<Card.Header>
							<Card.Title>{m.make_prediction()}</Card.Title>
						</Card.Header>
						<Card.Content class="card-content-3">
							<div class="grid-box-7">
								<Button
									class={betSide
										? 'hopium-id-button'
										: 'hopium-id-button-2'}
									size="lg"
									onclick={() => {
										haptic.trigger('selection');
										betSide = true;
									}}
									disabled={question.aiResolution !== null}
								>
									<div class="inline-box-11">
										<span class="figure-5">{m.yes()}</span>
										<span class="ellipsis-5">{question.yesPercentage.toFixed(1)}%</span>
									</div>
								</Button>
								<Button
									class={!betSide
										? 'hopium-id-button-3'
										: 'hopium-id-button-2'}
									size="lg"
									onclick={() => {
										haptic.trigger('selection');
										betSide = false;
									}}
									disabled={question.aiResolution !== null}
								>
									<div class="inline-box-11">
										<span class="figure-5">{m.no()}</span>
										<span class="ellipsis-5">{question.noPercentage.toFixed(1)}%</span>
									</div>
								</Button>
							</div>

							<div class="stack">
								<Input
									type="number"
									inputmode="decimal"
									step="0.01"
									min="0.01"
									placeholder={m.enter_amount()}
									bind:value={customBetAmount}
									disabled={question.aiResolution !== null}
									onkeydown={(event: KeyboardEvent) => {
										if (event.key === 'Enter' && question.aiResolution === null) placeBet();
									}}
								/>
							</div>

							<div class="flex-wrapper inline-box-3">
								<Button
									variant="outline"
									class="hopium-id-button-4"
									onclick={() => (customBetAmount = '1')}
									disabled={question.aiResolution !== null}
								>
									$1
								</Button>
								<Button
									variant="outline"
									class="hopium-id-button-4"
									onclick={() => (customBetAmount = '20')}
									disabled={question.aiResolution !== null}
								>
									$20
								</Button>
								<Button
									variant="outline"
									class="hopium-id-button-4"
									onclick={() => (customBetAmount = '100')}
									disabled={question.aiResolution !== null}
								>
									$100
								</Button>
								<Button
									variant="outline"
									class="hopium-id-button-4"
									onclick={() => (customBetAmount = userBalance.toString())}
									disabled={question.aiResolution !== null}
								>
									{m.max()}
								</Button>
							</div>

							<div class="stack">
								<div class="bar-3">
									<span class="tone-muted">{m.to_win()}</span>
									<span class="badge">
										${estimatedWin.toFixed(2)}
									</span>
								</div>
								<div class="bar-3">
									<span class="tone-muted">{m.balance_2()}</span>
									<span class="badge">
										${userBalance.toFixed(2)}
									</span>
								</div>
							</div>

							<Button
								class="button"
								size="lg"
								disabled={!customBetAmount ||
									Number(customBetAmount) <= 0 ||
									Number(customBetAmount) > userBalance ||
									placingBet ||
									question.aiResolution !== null}
								onclick={placeBet}
							>
								{#if placingBet}
									<HugeiconsIcon icon={Loading03Icon} class="icon" />
									{m.placing_prediction()}
								{:else}
									{m.pay_custombetamount({ customBetAmount: Number(customBetAmount || 0).toFixed(2) })}
								{/if}
							</Button>
						</Card.Content>
					</Card.Root>

					{#if !$USER_DATA}
						<Card.Root>
							<Card.Header>
								<Card.Title>{m.start_predicting()}</Card.Title>
							</Card.Header>
							<Card.Content>
								<div class="spaced-6">
									<p class="note-7">{m.sign_in_to_make_predictions()}</p>
									<Button size="lg" onclick={() => (shouldSignIn = true)}>{m.sign_in()}</Button>
								</div>
							</Card.Content>
						</Card.Root>
					{/if}
				</div>
			</div>

			<div class="grid-box-8">
				{#if $USER_DATA && question.userBets && question.userBets.totalAmount && question.userBets.totalAmount > 0}
					<Card.Root class="card-4">
						<Card.Header>
							<Card.Title class="inline-box-2">
								{m.your_position()}
							</Card.Title>
						</Card.Header>
						<Card.Content>
							<div class="stack-3">
								{#if question.userBets.yesAmount > 0}
									<div class="bar">
										<div>
											<div class="part-9">{m.yes_stake()}</div>
											<div class="fine-print">
												{m.payout_estimatedyespayout({ estimatedYesPayout: estimatedYesPayout.toFixed(2) })}
											</div>
										</div>
										<div class="figure-6">
											${question.userBets.yesAmount.toFixed(2)}
										</div>
									</div>
								{/if}
								{#if question.userBets.noAmount > 0}
									<div class="bar">
										<div>
											<div class="part-10">{m.no_stake()}</div>
											<div class="fine-print">
												{m.payout_estimatednopayout({ estimatedNoPayout: estimatedNoPayout.toFixed(2) })}
											</div>
										</div>
										<div class="figure-7">
											${question.userBets.noAmount.toFixed(2)}
										</div>
									</div>
								{/if}
								{#if question.userBets.yesAmount > 0 && question.userBets.noAmount > 0}
									<Separator />
								{/if}
								<div class="bar">
									<span class="note-8">{m.total_invested()}</span>
									<span class="figure-3">${question.userBets.totalAmount.toFixed(2)}</span>
								</div>
							</div>
						</Card.Content>
					</Card.Root>
				{:else if $USER_DATA}
					<Card.Root class="card-4">
						<Card.Header>
							<Card.Title>
								<div class="inline-box-12">
									{m.place_your_prediction()}
								</div>
							</Card.Title>
						</Card.Header>
						<Card.Content>
							{#if question.status === 'ACTIVE'}
								<p class="note-9">
									{m.you_havent_made_any_predictions_yet()}
								</p>
							{:else}
								<div class="spaced-6">
									<p class="note">{m.this_question_has_been_resolved()}</p>
								</div>
							{/if}
						</Card.Content>
					</Card.Root>
				{/if}

				<Card.Root class="card-4">
					<Card.Header>
						<Card.Title class="inline-box-2">
							{m.market_stats()}
						</Card.Title>
					</Card.Header>
					<Card.Content>
						<div class="bar-2">
							<span class="note">{m.total_volume()}</span>
							<span class="copy-11">
								${question.totalAmount.toFixed(2)}
							</span>
						</div>
						<div class="bar-2">
							<span class="note">{m.total_predictions()}</span>
							<span class="copy-11">
								{question.recentBets?.length || 0}
							</span>
						</div>
						<div class="bar-2">
							<span class="note">{m.created()}</span>
							<span class="copy-11">
								{formatDateWithYear(question.createdAt)}
							</span>
						</div>
						{#if question.status === 'ACTIVE'}
							<div class="bar-2">
								<span class="note">{m.resolves()}</span>
								<span class="copy-11">
									{formatDateWithYear(question.resolutionDate)}
								</span>
							</div>
						{/if}
					</Card.Content>
				</Card.Root>
			</div>

			{#if question.recentBets && question.recentBets.length > 0}
				<Card.Root>
					<Card.Header>
						<Card.Title class="inline-box-2">
							{m.recent_activity()}
						</Card.Title>
					</Card.Header>
					<Card.Content>
						<div class="card-content-2">
							{#each question.recentBets as bet}
								{#if bet.user}
									<div class="bar-7">
										<div class="inline-box-13">
											<HoverCard.Root>
												<HoverCard.Trigger class="sized-2">
													<button
														class="button-3"
														onclick={() => goto(`/user/${bet.user?.username}`)}
													>
														<Avatar.Root class="hopium-id-avatar">
															<Avatar.Image
																src={getPublicUrl(bet.user?.image || null)}
																alt={bet.user?.name || bet.user?.username}
															/>
															<Avatar.Fallback class="title"
																>{(bet.user?.name || bet.user?.username || 'U').charAt(
																	0
																)}</Avatar.Fallback
															>
														</Avatar.Root>
														<div class="sized-2">
															<div class="part-11">
																<UserName
																	name={bet.user?.name || m.deleted_user()}
																	nameColor={bet.user?.nameColor}
																	username={bet.user?.username}
																/>
															</div>
															<div class="fine-print-6">
																@{bet.user?.username || 'deleted_user'}
															</div>
														</div>
													</button>
												</HoverCard.Trigger>
												<HoverCard.Content class="hover-card-content">
													{#if bet.user?.id}
														<UserProfilePreview userId={bet.user?.id} />
													{/if}
												</HoverCard.Content>
											</HoverCard.Root>
											<Badge variant={bet.side ? 'success' : 'destructive'} class="avatar">
												{bet.side ? m.yes() : m.no()}
											</Badge>
										</div>
										<div class="part-12">
											<div class="part-13">${bet.amount.toFixed(2)}</div>
											<div class="fine-print-7">
												{new Date(bet.createdAt).toLocaleDateString(currentLocale())}
											</div>
										</div>
									</div>
								{/if}
							{/each}
						</div>
					</Card.Content>
				</Card.Root>
			{/if}
		</div>

		{#if question.status === 'ACTIVE' && question.aiResolution === null}
			<div
				class="hopium-id-box {predictionCardVisible
					? 'hopium-id-dimmed'
					: ''}"
				aria-hidden={predictionCardVisible || undefined}
			>
				<p class="fine-print-8">
					<span class="copy-12">{m.yespercentage_yes_2({ yesPercentage: question.yesPercentage.toFixed(1) })}</span>
					· {formatTimeUntil(question.resolutionDate).startsWith('Ended')
						? m.resolving()
						: m.ends_in_resolutiondate({ resolutionDate: formatTimeUntil(question.resolutionDate) })}
				</p>
				{#if $USER_DATA}
					<div class="grid-box-2">
						<Button
							size="lg"
							class="hopium-id-button-5"
							onclick={() => pickSide(true)}
						>
							<span class="copy-4">{m.yes()}</span>
							<span class="copy-13">{question.yesPercentage.toFixed(1)}¢</span>
						</Button>
						<Button size="lg" variant="destructive" class="hopium-id-button-6" onclick={() => pickSide(false)}>
							<span class="copy-4">{m.no()}</span>
							<span class="copy-13">{question.noPercentage.toFixed(1)}%</span>
						</Button>
					</div>
				{:else}
					<Button size="lg" class="hopium-id-button-7" onclick={() => (shouldSignIn = true)}>
						{m.sign_in_to_predict()}
					</Button>
				{/if}
			</div>
		{/if}
	{/if}
</div>

<style>
	.title-3 {
		margin-bottom: 0.5rem;
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.inline-box-9 {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
	}

	@media (width >= 40rem) {
		.inline-box-9 {
			align-items: center;
		}
	}

	.spaced-5 {
		flex-shrink: 0;
		border-radius: var(--radius);
		background-color: var(--muted);
		padding: 0.5rem;
	}

	@media (width >= 40rem) {
		.spaced-5 {
			padding: 1rem;
		}
	}

	:global(.hopium-id-icon) {
		height: 2rem;
		width: 2rem;
	}

	@media (width >= 40rem) {
		:global(.hopium-id-icon) {
			height: 3.5rem;
			width: 3.5rem;
		}
	}

	.title-4 {
		overflow-wrap: break-word;
	}

	:global(.hopium-id-badge-2) {
		border-color: var(--muted-foreground);
		color: var(--muted-foreground);
	}

	.inline-box-10 {
		margin-top: 0.75rem;
		margin-bottom: 1rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.hopium-id-hover-card-trigger) {
		display: flex;
		max-width: 180px;
		cursor: pointer;
		align-items: center;
		gap: 0.25rem;
		border-radius: var(--radius-sm);
		text-underline-offset: 4px;
	}

	@media (hover: hover) {
		:global(.hopium-id-hover-card-trigger:hover) {
			text-decoration-line: underline;
		}
	}

	:global(.hopium-id-hover-card-trigger:focus-visible) {
		outline-style: solid;
		outline-width: 2px;
		outline-offset: 8px;
	}

	@media (width >= 40rem) {
		:global(.hopium-id-hover-card-trigger) {
			max-width: 220px;
		}
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 2rem;
	}

	.grid-box-6 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 2rem;
	}

	@media (width >= 64rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.figure-4 {
		font-size: 2.25rem;
		line-height: 1.1111;
		font-weight: 700;
		color: var(--success);
	}

	.note-8 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--muted-foreground);
	}

	.center-3 {
		display: flex;
		height: 240px;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius);
		border-width: 2px;
		border-style: dashed;
		border-color: var(--muted);
	}

	@media (width >= 40rem) {
		.center-3 {
			height: 400px;
		}
	}

	:global(.hopium-id-icon-48) {
		margin-inline: auto;
		margin-bottom: 0.75rem;
		height: 3rem;
		width: 3rem;
		color: var(--muted-foreground);
	}

	.sized-3 {
		height: 280px;
		width: 100%;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
	}

	@media (width >= 40rem) {
		.sized-3 {
			height: 400px;
		}
	}

	:global(:where(.hopium-id-stack > :not(:last-child))) {
		margin-bottom: 1.5rem;
	}

	@media (width >= 64rem) {
		:global(.hopium-id-stack) {
			grid-column: span 1 / span 1;
		}
	}

	.grid-box-7 {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
	}

	.inline-box-11 {
		display: flex;
		width: 100%;
		min-width: 0;
		align-items: baseline;
		justify-content: center;
		gap: 0.375rem;
	}

	.figure-5 {
		font-size: 1rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.ellipsis-5 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.hopium-id-button-4) {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.spaced-6 {
		padding-block: 1.5rem;
		text-align: center;
	}

	.grid-box-8 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1.5rem;
	}

	@media (width >= 64rem) {
		.grid-box-8 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}


	.part-9 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--success);
	}

	.figure-6 {
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 700;
		color: var(--success);
	}

	.part-10 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--destructive);
	}

	.figure-7 {
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 700;
		color: var(--destructive);
	}

	.inline-box-12 {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.note-9 {
		margin-bottom: 1.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-variant-numeric: tabular-nums;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		border-radius: var(--radius-xl);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	@media (width >= 40rem) {
		.bar-7 {
			padding: 1rem;
		}
	}

	.inline-box-13 {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.inline-box-13 {
			gap: 1rem;
		}
	}

	.button-3 {
		display: flex;
		max-width: 100%;
		min-width: 0;
		cursor: pointer;
		align-items: center;
		gap: 0.5rem;
		text-align: left;
	}

	@media (width >= 40rem) {
		.button-3 {
			gap: 0.75rem;
		}
	}

	:global(.hopium-id-avatar) {
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
	}

	@media (width >= 40rem) {
		:global(.hopium-id-avatar) {
			height: 2.5rem;
			width: 2.5rem;
		}
	}

	.part-11 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 700;
	}

	@media (hover: hover) {
		.part-11:hover {
			text-decoration-line: underline;
		}
	}

	.fine-print-6 {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.fine-print-6 {
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}

	.part-12 {
		flex-shrink: 0;
		text-align: right;
	}

	.part-13 {
		font-size: 1rem;
		line-height: 1.5;
		font-weight: 700;
	}

	@media (width >= 40rem) {
		.part-13 {
			font-size: 1.125rem;
			line-height: 1.5556;
		}
	}

	.fine-print-7 {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.fine-print-7 {
			font-size: 0.875rem;
			line-height: 1.4286;
		}
	}

	:global(.hopium-id-box) {
		position: sticky;
		bottom: 0;
		z-index: 20;
		margin-inline: -1rem;
		margin-top: 1.5rem;
		border-top-style: solid;
		border-top-width: 1px;
		background-color: color-mix(in oklab, var(--background) 95%, transparent);
		padding-inline: 1rem;
		padding-top: 0.75rem;
		padding-bottom: 0.75rem;
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
		transition-property: translate,opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 200ms;
	}

	@supports (backdrop-filter: blur(0)) {
		:global(.hopium-id-box) {
			background-color: color-mix(in oklab, var(--background) 80%, transparent);
		}
	}

	@media (width < 48rem) {
		:global(.hopium-id-box) {
			bottom: calc(3.5rem + env(safe-area-inset-bottom));
		}
	}

	@media (width >= 40rem) {
		:global(.hopium-id-box) {
			margin-inline: -2.5rem;
			padding-inline: 2.5rem;
		}
	}

	@media (width >= 48rem) {
		:global(.hopium-id-box) {
			padding-bottom: calc(0.75rem + env(safe-area-inset-bottom));
		}
	}

	@media (width >= 64rem) {
		:global(.hopium-id-box) {
			display: none;
		}
	}

	@media (width < 48rem) {
		:global(:root[data-typing] .hopium-id-box) {
			display: none;
		}
	}

	.fine-print-8 {
		margin-bottom: 0.5rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.copy-12 {
		font-weight: 500;
		color: var(--success);
	}

	:global(.hopium-id-button-5) {
		height: 2.75rem;
		background-color: oklch(0.5 0.135 150);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.hopium-id-button-5:hover) {
			background-color: oklch(0.45 0.13 150);
		}
	}

	.copy-13 {
		font-size: 0.875rem;
		line-height: 1.4286;
		opacity: 90%;
	}

	:global(.hopium-id-button-6) {
		height: 2.75rem;
	}

	:global(.hopium-id-button-7) {
		height: 2.75rem;
		width: 100%;
	}


	:global(.hopium-id-button) {
		width: 100%;
		padding-inline: 0.5rem;
		background-color: oklch(0.5 0.135 150);
		color: #fff;
	}

	@media (hover: hover) {
		:global(.hopium-id-button:hover) {
			background-color: oklch(0.45 0.13 150);
		}
	}

	:global(.hopium-id-button-2) {
		width: 100%;
		padding-inline: 0.5rem;
		background-color: var(--muted);
		color: var(--foreground);
	}

	@media (hover: hover) {
		:global(.hopium-id-button-2:hover) {
			background-color: color-mix(in oklab, var(--muted) 80%, transparent);
		}
	}

	:global(.hopium-id-button-3) {
		width: 100%;
		padding-inline: 0.5rem;
		background-color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.hopium-id-button-3:hover) {
			background-color: color-mix(in oklab, var(--destructive) 90%, transparent);
		}
	}

	:global(.hopium-id-dimmed) {
		pointer-events: none;
		translate: 0 1rem;
		opacity: 0%;
	}
</style>
