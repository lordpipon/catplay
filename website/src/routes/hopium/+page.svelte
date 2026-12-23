	<script lang="ts">
	import { onSurface } from '$lib/utils/keyboard';
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import PullToRefresh from '$lib/components/self/PullToRefresh.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Badge } from '$lib/components/ui/badge';
	import * as Avatar from '$lib/components/ui/avatar';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import HopiumSkeleton from '$lib/components/self/skeletons/HopiumSkeleton.svelte';
	import SEO from '$lib/components/self/SEO.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		TradeUpIcon,
		TradeDownIcon,
		Add01Icon,
		Clock01Icon,
		SparklesIcon,
		Globe02Icon,
		Loading03Icon,
		Tick01Icon,
		Cancel01Icon
	} from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import { PORTFOLIO_SUMMARY, fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { toast } from 'svelte-sonner';
	import { onMount } from 'svelte';
	import { formatDateWithYear, formatTimeUntil, formatValue, getPublicUrl } from '$lib/utils';
	import { goto } from '$app/navigation';
	import type { PredictionQuestion } from '$lib/types/prediction';
	import { haptic } from '$lib/stores/haptics';

	let questions = $state<PredictionQuestion[]>([]);
	let loading = $state(true);
	let activeTab = $state('active');
	let showCreateDialog = $state(false);

	// Create question form
	let newQuestion = $state('');
	let creatingQuestion = $state(false);

	let userBalance = $derived($PORTFOLIO_SUMMARY ? $PORTFOLIO_SUMMARY.baseCurrencyBalance : 0);

	onMount(() => {
		fetchQuestions();
		if ($USER_DATA) {
			fetchPortfolioSummary();
		}
	});

	async function fetchQuestions() {
		try {
			const status =
				activeTab === 'active' ? 'ACTIVE' : activeTab === 'resolved' ? 'RESOLVED' : 'ALL';

			// TODO: PAGINATION
			const response = await fetch(`/api/hopium/questions?status=${status}&limit=50`);
			if (response.ok) {
				const data = await response.json();
				questions = data.questions;
			} else {
				toast.error(m.failed_to_load_questions());
			}
		} catch (e) {
			console.error('Failed to fetch questions:', e);
			toast.error(m.failed_to_load_questions());
		} finally {
			loading = false;
		}
	}

	async function createQuestion() {
		if (!newQuestion.trim()) {
			toast.error(m.please_enter_a_question());
			return;
		}

		creatingQuestion = true;
		try {
			const response = await fetch('/api/hopium/questions/create', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					question: newQuestion
				})
			});

			const result = await response.json();
			if (response.ok) {
				haptic.trigger('success');
				toast.success(m.question_created_successfully());
				showCreateDialog = false;
				newQuestion = '';
				fetchQuestions();
				fetchPortfolioSummary();
			} else {
				toast.error(translateText(result.error || m.failed_to_create_question()), { duration: 20000 });
			}
		} catch (e) {
			toast.error(m.network_error());
		} finally {
			creatingQuestion = false;
		}
	}

	function handleCreateQuestion() {
		if (!$USER_DATA) {
			toast.error(m.you_must_be_logged_in_to());
			return;
		}
		if (userBalance <= 100_000) {
			toast.error(m.you_need_at_least_100_000());
			return;
		}
		showCreateDialog = true;
	}

	$effect(() => {
		if (activeTab) {
			loading = true;
			fetchQuestions();
		}
	});

	// Custom tabs implementation
	const tabs = [
		{ value: 'active', label: m.active() },
		{ value: 'resolved', label: m.resolved() },
		{ value: 'all', label: m.all() }
	];
</script>

<SEO
	title={m.hopium_catplay()}
	description="AI-powered prediction markets in the Catplay simulation game. Create yes/no questions, predict outcomes with virtual currency, and test your forecasting skills."
	keywords="AI prediction markets game, virtual prediction simulation, cryptocurrency prediction game, forecasting game, virtual currency predictions"
/>

<Dialog.Root bind:open={showCreateDialog}>
	<Dialog.Content class="hopium-dialog-content">
		<Dialog.Header>
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={SparklesIcon} class="icon-20" />
				{m.create()}
			</Dialog.Title>
			<Dialog.Description>{m.create_a_yes_no_question_that()}</Dialog.Description>
		</Dialog.Header>

		<div class="card-content-2">
			<div class="stack">
				<Label for="question">{m.question()}</Label>
				<Input
					id="question"
					bind:value={newQuestion}
					placeholder={m.will_skibidi_reach_100_price_today()}
					maxlength={200}
				/>
				<p class="fine-print">{m.count_200_characters({ count: newQuestion.length })}</p>
				<p class="fine-print">
					{m.the_ai_will_automatically_determine_the()}
				</p>
			</div>
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (showCreateDialog = false)}>{m.cancel()}</Button>
			<Button onclick={createQuestion} disabled={creatingQuestion || !newQuestion.trim()}>
				{#if creatingQuestion}
					<HugeiconsIcon icon={Loading03Icon} class="icon" />
					{m.processing()}
				{:else}
					{m.publish()}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<PullToRefresh onRefresh={fetchQuestions} />

<div class="page">
	<header class="header">
		<div>
			<h1 class="input">
				{m.hopium()}
			</h1>
			<p class="note-3">
				{m.bet_yes_or_no_on_what()}
			</p>
		</div>
	</header>

	<div class="button">
		<div class="inline-box-9">
			<div
				class="center-3"
			>
				<div class="grid-box-5">
					{#each tabs as tab}
						<button
							onclick={() => {
								haptic.trigger('selection');
								activeTab = tab.value;
							}}
							class="hopium-button"
							data-state={activeTab === tab.value ? 'active' : 'inactive'}
						>
							{tab.label}
						</button>
					{/each}
				</div>
			</div>
			{#if $USER_DATA}
				<Button onclick={handleCreateQuestion}>
					<HugeiconsIcon icon={Add01Icon} class="" />
					{m.ask()}
				</Button>
			{/if}
		</div>

		<div class="part-9">
			{#if loading}
				<HopiumSkeleton />
			{:else if questions.length === 0}
				<div class="spaced-3">
					<h3 class="title-2">{m.no_questions_yet()}</h3>
					<p class="note-3">{m.be_the_first_to_create_a()}</p>
				</div>
			{:else}
				<div class="grid-box-6">
					{#each questions as question}
						<Card.Root class="hopium-card"
							onclick={onSurface(() => goto(`/hopium/${question.id}`))}
						>
							<Card.Header>
								<div class="bar-4">
									<div class="sized">
										<h3 class="title-3">
											<a href="/hopium/{question.id}">{question.question}</a>
										</h3>
									</div>

									<div class="column-3">
										{#if question.status === 'RESOLVED'}
											<Badge
												variant={question.aiResolution ? 'success' : 'destructive'}
												class="hopium-badge"
											>
												{#if question.aiResolution}
													<HugeiconsIcon icon={Tick01Icon} class="" />
													{m.yes()}
												{:else}
													<HugeiconsIcon icon={Cancel01Icon} class="" />
													{m.no()}
												{/if}
											</Badge>
										{:else if question.status === 'CANCELLED'}
											<Badge
												variant="outline"
												class="hopium-badge-3"
											>
												<HugeiconsIcon icon={Cancel01Icon} class="" />
												{m.skip_2()}
											</Badge>
										{/if}

										<div class="inline-box-10">
											<svg class="icon-4" viewBox="0 0 64 32">
												<path
													d="M 8 28 A 24 24 0 0 1 56 28"
													fill="none"
													stroke="var(--muted-foreground)"
													stroke-width="3"
													stroke-linecap="round"
													opacity="0.3"
												/>
												<path
													d="M 8 28 A 24 24 0 0 1 56 28"
													fill="none"
													stroke="var(--primary)"
													stroke-width="3"
													stroke-linecap="round"
													stroke-dasharray={Math.PI * 24}
													stroke-dashoffset={Math.PI * 24 -
														(question.yesPercentage / 100) * Math.PI * 24}
													class="part-10"
												/>
											</svg>
											<div class="overlay">
												{question.yesPercentage.toFixed(0)}%
											</div>
										</div>
									</div>
								</div>

								<div class="inline-box-11">
									<div class="inline-box-4">
										<HugeiconsIcon icon={Clock01Icon} class="icon-12" />
										{#if question.status === 'ACTIVE'}
											{formatTimeUntil(question.resolutionDate).startsWith('Ended')
												? m.resolving()
												: m.resolutiondate_remaining({ resolutionDate: formatTimeUntil(question.resolutionDate) })}
										{:else}
											{m.resolved_resolvedat({ resolvedAt: formatDateWithYear(question.resolvedAt || '') })}
										{/if}
									</div>
									<span>•</span>
									<div class="inline-box-4">
										{formatValue(question.totalAmount)}
									</div>
									{#if question.requiresWebSearch}
										<span>•</span>
										<HugeiconsIcon icon={Globe02Icon} class="hopium-icon-12" />
									{/if}
								</div>

								<div class="inline-box-12">
									<HoverCard.Root>
										<HoverCard.Trigger>
											<button
												class="button-3"
											>
												<Avatar.Root class="icon-20">
													<Avatar.Image
														src={getPublicUrl(question.creator.image)}
														alt={question.creator.name}
													/>
													<Avatar.Fallback class="copy-3"
														>{question.creator.name.charAt(0)}</Avatar.Fallback
													>
												</Avatar.Root>
												<span class="tone-muted"
													><UserName
														name={question.creator.name}
														nameColor={question.creator.nameColor}
														username={question.creator.username}
													/></span
												>
											</button>
										</HoverCard.Trigger>
										<HoverCard.Content class="hover-card-content">
											<UserProfilePreview userId={question.creator.id} />
										</HoverCard.Content>
									</HoverCard.Root>
								</div>

								{#if question.userBets && (question.userBets.yesAmount > 0 || question.userBets.noAmount > 0)}
									<div class="inline-box-13">
										<span>{m.your_stakes()}</span>
										{#if question.userBets.yesAmount > 0}
											<div class="inline-box-4">
												<HugeiconsIcon icon={TradeUpIcon} class="hopium-icon-12-2" />
												<span class="tone-up"
													>{m.yes_yesamount({ yesAmount: question.userBets.yesAmount.toFixed(2) })}</span
												>
											</div>
										{/if}
										{#if question.userBets.noAmount > 0}
											<div class="inline-box-4">
												<HugeiconsIcon icon={TradeDownIcon} class="hopium-icon-12-3" />
												<span class="tone-down"
													>{m.no_noamount({ noAmount: question.userBets.noAmount.toFixed(2) })}</span
												>
											</div>
										{/if}
									</div>
								{/if}
							</Card.Header>
						</Card.Root>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	@media (width >= 40rem) {
		:global(.hopium-dialog-content) {
			max-width: 32rem;
		}
	}

	.inline-box-9 {
		margin-bottom: 1.5rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.center-3 {
		display: inline-flex;
		height: 2.25rem;
		width: fit-content;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius);
		background-color: var(--muted);
		padding: 3px;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		width: 100%;
		max-width: 28rem;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	:global(.hopium-button) {
		display: inline-flex;
		height: calc(100% - 1px);
		flex: 1;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: transparent;
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		white-space: nowrap;
		color: var(--foreground);
		transition-property: color,box-shadow;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.hopium-button:focus-visible) {
		border-color: var(--ring);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
		outline-style: solid;
		outline-width: 1px;
		outline-color: var(--ring);
	}

	:global(.hopium-button:disabled) {
		pointer-events: none;
		opacity: 50%;
	}

	:global(.hopium-button[data-state="active"]) {
		background-color: var(--background);
		color: var(--foreground);
		box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
	}

	.part-9 {
		flex: 1;
		outline-style: none;
	}

	.grid-box-6 {
		display: grid;
		gap: 1.5rem;
	}

	@media (width >= 48rem) {
		.grid-box-6 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (width >= 64rem) {
		.grid-box-6 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	:global(.hopium-card) {
		display: flex;
		cursor: pointer;
		flex-direction: column;
	}

	@media (hover: hover) {
		:global(.hopium-card:hover) {
			background-color: var(--muted);
		}
	}

	.title-3 {
		font-size: 1.125rem;
		line-height: 1.5556;
		font-weight: 500;
		overflow-wrap: break-word;
	}

	.column-3 {
		display: flex;
		flex-shrink: 0;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.5rem;
	}

	:global(.hopium-badge) {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.25rem;
	}

	:global(.hopium-badge-3) {
		display: flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.25rem;
		border-color: var(--muted-foreground);
		color: var(--muted-foreground);
	}

	.inline-box-10 {
		position: relative;
		display: flex;
		height: 3rem;
		width: 4rem;
		align-items: flex-end;
		justify-content: center;
	}

	.icon-4 {
		height: 2.5rem;
		width: 4rem;
	}

	.part-10 {
		transition-property: all;
		transition-duration: 300ms;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
	}

	.overlay {
		position: absolute;
		bottom: 0;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	.inline-box-11 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.hopium-icon-12) {
		height: 0.75rem;
		width: 0.75rem;
		color: var(--info);
	}

	.inline-box-12 {
		margin-top: 0.5rem;
		margin-bottom: 0.5rem;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.button-3 {
		display: flex;
		cursor: pointer;
		align-items: center;
		gap: 0.5rem;
		text-align: left;
	}

	@media (hover: hover) {
		.button-3:hover {
			text-decoration-line: underline;
		}
	}

	.inline-box-13 {
		display: flex;
		align-items: center;
		gap: 1rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	:global(.hopium-icon-12-2) {
		height: 0.75rem;
		width: 0.75rem;
		color: var(--success);
	}

	:global(.hopium-icon-12-3) {
		height: 0.75rem;
		width: 0.75rem;
		color: var(--destructive);
	}

</style>
