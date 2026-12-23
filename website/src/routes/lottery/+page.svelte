<script lang="ts">
	import { currentLocale, translateText } from '$lib/i18n';
	import { onMount, onDestroy } from 'svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Badge } from '$lib/components/ui/badge';
	import { Separator } from '$lib/components/ui/separator';
	import SEO from '$lib/components/self/SEO.svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Ticket01Icon, Refresh01Icon } from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import { fetchPortfolioSummary } from '$lib/stores/portfolio-data';
	import { toast } from 'svelte-sonner';
	import { formatValue } from '$lib/utils';
	import { m as i18n } from '$lib/paraglide/messages';

	let { data } = $props();

	let current = $state(data.current);
	let pastDraws = $state(data.history ?? []);
	let weekly = $state(data.weekly);
	let weeklyHistory = $state(data.weeklyHistory ?? []);

	let activeTab = $state('daily');
	let quantity = $state(1);
	let purchasing = $state(false);
	let shouldSignIn = $state(false);
	let refreshing = $state(false);
	let countdown = $state('--h --m --s');
	let weeklyCountdown = $state('--h --m --s');
	let timer: ReturnType<typeof setInterval> | null = null;

	let pickedNumbers = $state<number[]>([]);
	let weeklyPurchasing = $state(false);
	let randomCount = $state(1);

	let donateAmount = $state('');
	let donating = $state(false);

	let news = $state<any[]>([]);
	let newsLoading = $state(false);
	let newsLoaded = $state(false);

	function combination(n: number, k: number): number {
		if (k > n) return 0;
		if (k > n / 2) k = n - k;
		let res = 1;
		for (let i = 1; i <= k; i++) {
			res = (res * (n - i + 1)) / i;
		}
		return Math.round(res);
	}

	function tick() {
		if (current?.draw?.drawDate) {
			const diff = new Date(current.draw.drawDate).getTime() - Date.now();
			if (diff <= 0) {
				countdown = '00h 00m 00s';
			} else {
				const h = Math.floor(diff / 3_600_000);
				const m = Math.floor((diff % 3_600_000) / 60_000);
				const s = Math.floor((diff % 60_000) / 1_000);
				countdown = `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
			}
		}
		if (weekly?.draw?.drawDate) {
			const diff = new Date(weekly.draw.drawDate).getTime() - Date.now();
			if (diff <= 0) {
				weeklyCountdown = '00h 00m 00s';
			} else {
				const d = Math.floor(diff / 86_400_000);
				const h = Math.floor((diff % 86_400_000) / 3_600_000);
				const m = Math.floor((diff % 3_600_000) / 60_000);
				const s = Math.floor((diff % 60_000) / 1_000);
				weeklyCountdown = `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
			}
		}
	}

	async function refresh() {
		refreshing = true;
		try {
			const [cr, hr, wr, whr] = await Promise.all([
				fetch('/api/lottery'),
				fetch('/api/lottery/history?limit=10'),
				fetch('/api/lottery/weekly'),
				fetch('/api/lottery/weekly/history?limit=5')
			]);
			if (cr.ok) current = await cr.json();
			if (hr.ok) pastDraws = (await hr.json()).draws ?? [];
			if (wr.ok) weekly = await wr.json();
			if (whr.ok) weeklyHistory = (await whr.json()).draws ?? [];
			if (newsLoaded) await loadNews(true);
		} finally {
			refreshing = false;
		}
	}

	async function loadNews(force = false) {
		if (newsLoaded && !force) return;
		newsLoading = true;
		try {
			const r = await fetch('/api/lottery/news?limit=40');
			if (r.ok) news = (await r.json()).news ?? [];
			newsLoaded = true;
		} finally {
			newsLoading = false;
		}
	}

	$effect(() => {
		if (activeTab === 'news' && !newsLoaded) loadNews();
	});

	async function purchase() {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		if (purchasing) return;
		const qty = Math.floor(Number(quantity));
		if (!Number.isInteger(qty) || qty < 1 || qty > 1000) {
			toast.error(i18n.please_enter_a_valid_quantity_between());
			return;
		}
		purchasing = true;
		try {
			const res = await fetch('/api/lottery/purchase', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ quantity: qty })
			});
			const result = await res.json();
			if (!res.ok) {
				toast.error(translateText(result.message || i18n.failed_to_purchase_tickets()));
				return;
			}
			toast.success(i18n.successfully_purchased_n_ticket_s({ n: String(qty) }));
			await refresh();
			fetchPortfolioSummary();
		} catch {
			toast.error(i18n.failed_to_purchase_tickets());
		} finally {
			purchasing = false;
		}
	}

	async function purchaseWeekly() {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		if (weeklyPurchasing) return;
		const need = weekly?.baseNumbers ?? 6;
		if (pickedNumbers.length < need) {
			toast.error(i18n.pick_at_least_n_numbers({ n: String(need) }));
			return;
		}
		weeklyPurchasing = true;
		try {
			const res = await fetch('/api/lottery/weekly/purchase', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ numbers: pickedNumbers })
			});
			const result = await res.json();
			if (!res.ok) {
				toast.error(translateText(result.message || i18n.failed_to_purchase_tickets()));
				return;
			}
			toast.success(i18n.weekly_ticket_s_purchased());
			pickedNumbers = [];
			await refresh();
			fetchPortfolioSummary();
		} catch {
			toast.error(i18n.failed_to_purchase_tickets());
		} finally {
			weeklyPurchasing = false;
		}
	}

	async function purchaseRandomWeekly() {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		if (weeklyPurchasing) return;
		const cnt = Math.floor(Number(randomCount));
		if (!Number.isInteger(cnt) || cnt < 1 || cnt > 1000) {
			toast.error(i18n.please_enter_a_valid_quantity_between());
			return;
		}
		weeklyPurchasing = true;
		try {
			const res = await fetch('/api/lottery/weekly/purchase', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ random: cnt })
			});
			const result = await res.json();
			if (!res.ok) {
				toast.error(translateText(result.message || i18n.failed_to_purchase_tickets()));
				return;
			}
			toast.success(`${cnt} ${i18n.weekly_ticket_s_purchased()}`);
			await refresh();
			fetchPortfolioSummary();
		} catch {
			toast.error(i18n.failed_to_purchase_tickets());
		} finally {
			weeklyPurchasing = false;
		}
	}

	async function donate() {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		if (donating) return;
		const amt = Number(donateAmount);
		if (!Number.isFinite(amt) || amt < 1) {
			toast.error(i18n.minimum_donation_is_1());
			return;
		}
		if (amt > 1_000_000) {
			toast.error(i18n.maximum_donation_is_1_000_000());
			return;
		}
		donating = true;
		try {
			const res = await fetch('/api/lottery/donate', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ amount: amt })
			});
			const result = await res.json();
			if (!res.ok) {
				toast.error(translateText(result.message || i18n.donation_failed()));
				return;
			}
			toast.success(i18n.successfully_donated_amount_to_the_prize({ amount: formatValue(amt) }));
			donateAmount = '';
			await refresh();
			fetchPortfolioSummary();
		} catch {
			toast.error(i18n.donation_failed());
		} finally {
			donating = false;
		}
	}

	function toggleNumber(n: number) {
		const max = weekly?.maxChosenNumbers ?? 10;
		if (pickedNumbers.includes(n)) {
			pickedNumbers = pickedNumbers.filter((x) => x !== n);
		} else if (pickedNumbers.length < max) {
			pickedNumbers = [...pickedNumbers, n].sort((a, b) => a - b);
		}
	}

	onMount(() => {
		tick();
		timer = setInterval(tick, 1000);
	});
	onDestroy(() => {
		if (timer) clearInterval(timer);
	});

	let draw = $derived(current?.draw);
	let pool = $derived(draw?.prizePool ?? 0);
	let winnerAmt = $derived(pool * 0.9);
	let bankAmt = $derived(pool * 0.1);
	let drawChancePct = $derived(draw ? (draw.drawChance * 100).toFixed(2) : '0.00');
	let perTicketPct = $derived(current?.chancePerTicket ? (current.chancePerTicket * 100).toFixed(4) : '0.0000');
	let combinedPct = $derived(current?.userCombinedChance ? (current.userCombinedChance * 100).toFixed(2) : '0.00');
	let userTickets = $derived(current?.userTickets ?? 0);
	let ticketPrice = $derived(current?.ticketPrice ?? 500);
	let totalCost = $derived(Math.max(1, Math.floor(Number(quantity))) * ticketPrice);
	let drawDateFull = $derived(
		draw?.drawDate
			? new Date(draw.drawDate).toLocaleString(currentLocale(), {
					day: 'numeric',
					month: 'short',
					year: 'numeric',
					hour: '2-digit',
					minute: '2-digit',
					timeZone: 'UTC'
				}) + ' (UTC)'
			: ''
	);

	let wDraw = $derived(weekly?.draw);
	let wPool = $derived(wDraw?.prizePool ?? 0);
	let wDrawDateFull = $derived(
		wDraw?.drawDate
			? new Date(wDraw.drawDate).toLocaleString(currentLocale(), {
					day: 'numeric',
					month: 'short',
					year: 'numeric',
					hour: '2-digit',
					minute: '2-digit',
					timeZone: 'UTC'
				}) + ' (UTC)'
			: ''
	);
	let numbersCount = $derived(weekly?.numbersCount ?? 6);
	let numbersMax = $derived(weekly?.numbersMax ?? 60);
	let baseNumbers = $derived(weekly?.baseNumbers ?? 6);
	let maxChosenNumbers = $derived(weekly?.maxChosenNumbers ?? 10);
	let weeklyTicketPrice = $derived(weekly?.ticketPrice ?? 2500);
	let pickedCombinations = $derived(combination(pickedNumbers.length, baseNumbers));
	let pickedTotalCost = $derived(pickedCombinations * weeklyTicketPrice);
	let userWeeklyTickets = $derived(weekly?.userTickets ?? []);
	let ticketsExpanded = $state(false);
</script>

<SEO title={i18n.lottery_catplay({ lottery: i18n.lottery() })} description={i18n.play_the_daily_lottery_in_catplay()} />
<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page">
	<header class="header-2">
		<div>
			<h1 class="title-3">{i18n.lottery()}</h1>
			<p class="note-8">{i18n.daily_draw_90_to_the_winner()}</p>
		</div>
		<Button aria-label={i18n.refresh()} variant="outline" size="sm" onclick={refresh} disabled={refreshing} class="card-description">
			<HugeiconsIcon icon={Refresh01Icon} class="" />
		</Button>
	</header>

	<Tabs.Root bind:value={activeTab}>
		<Tabs.List class="card-2">
			<Tabs.Trigger value="daily">{i18n.daily()}</Tabs.Trigger>
			<Tabs.Trigger value="weekly">{i18n.weekly()}</Tabs.Trigger>
			<Tabs.Trigger value="news">{i18n.news()}</Tabs.Trigger>
		</Tabs.List>

		<Tabs.Content value="daily">
			{#if !draw}
				<div class="center-3">
					<p class="tone-muted">{i18n.loading_lottery()}</p>
				</div>
			{:else}
				<div class="card-content-3">
					<Card.Root>
						<Card.Content class="lottery-card-content">
							<p class="fine-print-6">
								{i18n.current_draw()} ·
								{new Date(draw.drawDate)
									.toLocaleDateString(currentLocale(), {
										month: 'short',
										day: 'numeric',
										year: 'numeric',
										timeZone: 'UTC'
									})
									.toUpperCase()}
							</p>
							<p class="figure-4">{formatValue(pool)}</p>
							<p class="note-9">{i18n.prize_pool()}</p>
							<Separator class="card-2" />
							<div class="grid-box-5">
								<div>
									<p class="figure-5">{formatValue(winnerAmt)}</p>
									<p class="fine-print">{i18n.winner_90()}</p>
								</div>
								<div>
									<p class="figure-6">{formatValue(bankAmt)}</p>
									<p class="fine-print">{i18n.bank_10()}</p>
								</div>
								<div>
									<p class="figure-7">{countdown}</p>
									<p class="fine-print">{i18n.draw_at()} {drawDateFull}</p>
								</div>
							</div>
						</Card.Content>
					</Card.Root>

					<div class="grid-box-6">
						<Card.Root>
							<Card.Header>
								<Card.Title>{i18n.prize_pool_breakdown()}</Card.Title>
							</Card.Header>
							<Card.Content class="stack">
								{#each [
									[i18n.ticket_revenue(), draw.ticketRevenue],
									[i18n.bank_contribution_20_of_profit(), draw.bankContribution],
									[i18n.donations(), draw.donations],
									[i18n.rollover_from_previous(), draw.rolloverAmount]
								] as [label, value] (label)}
									<div class="bar-3">
										<span class="tone-muted">{label}</span>
										<span class="badge">{formatValue(value as number)}</span>
									</div>
								{/each}
							</Card.Content>
						</Card.Root>

						<Card.Root>
							<Card.Header>
								<Card.Title>{i18n.tickets_odds()}</Card.Title>
							</Card.Header>
							<Card.Content class="stack">
								{#each [
									[i18n.tickets_sold(), draw.totalTickets.toLocaleString()],
									[i18n.chance_a_winner_is_drawn(), `${drawChancePct}%`],
									[i18n.your_chance_per_ticket(), `${perTicketPct}%`],
									[i18n.your_tickets_this_draw(), userTickets.toString()],
									[i18n.your_combined_chance_to_win(), `${combinedPct}%`]
								] as [label, value] (label)}
									<div class="bar-3">
										<span class="tone-muted">{label}</span>
										<span
											class={label === i18n.your_combined_chance_to_win() && Number(combinedPct) > 0
												? 'state'
												: 'state-2'}
										>
											{value}
										</span>
									</div>
								{/each}
							</Card.Content>
						</Card.Root>
					</div>

					<Card.Root>
						<Card.Header>
							<Card.Title>{i18n.purchase_tickets()}</Card.Title>
							<Card.Description>{i18n.price_per_ticket_tickets_are_valid({ price: formatValue(ticketPrice) })}</Card.Description>
						</Card.Header>
						<Card.Content>
							{#if $USER_DATA}
								<div class="lottery-stack">
									<div>
										<label class="label-2">{i18n.number_of_tickets()}</label>
										<Input aria-label={i18n.number_of_tickets()} type="number" min="1" max="1000" step="1" bind:value={quantity} class="lottery-input" />
									</div>
									<p class="note">
										{formatValue(ticketPrice)} {i18n.each()} · {i18n.total()}: {formatValue(totalCost)}
									</p>
									<Button onclick={purchase} disabled={purchasing || Number(quantity) < 1}>
										<HugeiconsIcon icon={Ticket01Icon} class="" />
										{purchasing ? i18n.purchasing() : i18n.purchase_tickets()}
									</Button>
								</div>
							{:else}
								<div class="spaced-5">
									<p class="note-2">{i18n.sign_in_to_purchase_lottery_tickets()}</p>
									<Button onclick={() => (shouldSignIn = true)}>{i18n.sign_in()}</Button>
								</div>
							{/if}
						</Card.Content>
					</Card.Root>

					<Card.Root>
						<Card.Header>
							<Card.Title>{i18n.donate_to_prize_pool()}</Card.Title>
							<Card.Description>{i18n.your_donation_goes_directly_to_the()}</Card.Description>
						</Card.Header>
						<Card.Content>
							{#if $USER_DATA}
								<div class="inline-box-9">
									<Input
										type="number"
										min="1"
										max="1000000"
										step="1"
										bind:value={donateAmount}
										placeholder={i18n.amount()}
										class="lottery-input"
									/>
									<Button onclick={donate} disabled={donating || !donateAmount || Number(donateAmount) < 1}>
										{donating ? i18n.donating() : i18n.donate()}
									</Button>
								</div>
							{:else}
								<div class="spaced-6">
									<p class="note-2">{i18n.sign_in_to_purchase_lottery_tickets()}</p>
									<Button onclick={() => (shouldSignIn = true)}>{i18n.sign_in()}</Button>
								</div>
							{/if}
						</Card.Content>
					</Card.Root>

					<Card.Root>
						<Card.Header>
							<Card.Title>{i18n.past_lotteries()}</Card.Title>
							<Card.Description>{i18n.completed_draws_and_rollovers_winners_are()}</Card.Description>
						</Card.Header>
						<Card.Content>
							<Table.Root>
								<Table.Header>
									<Table.Row>
										<Table.Head class="lottery-table-head">{i18n.date()}</Table.Head>
										<Table.Head class="lottery-table-head-2">{i18n.prize_pool()}</Table.Head>
										<Table.Head class="lottery-table-head-2">{i18n.tickets_sold()}</Table.Head>
										<Table.Head class="lottery-table-head-2">{i18n.status()}</Table.Head>
										<Table.Head class="lottery-table-head-2">{i18n.winner()}</Table.Head>
										<Table.Head class="lottery-table-head-3">{i18n.prize()}</Table.Head>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#if pastDraws.length === 0}
										<Table.Row>
											<Table.Cell colspan={6} class="lottery-table-cell">
												{i18n.no_completed_draws_yet()}
											</Table.Cell>
										</Table.Row>
									{:else}
										{#each pastDraws as d (d.id)}
											<Table.Row>
												<Table.Cell class="lottery-table-cell-2">
													{new Date(d.drawDate).toLocaleDateString(currentLocale(), {
														month: 'short',
														day: 'numeric',
														year: 'numeric',
														timeZone: 'UTC'
													})}
												</Table.Cell>
												<Table.Cell class="lottery-table-cell-3">{formatValue(d.prizePool)}</Table.Cell>
												<Table.Cell class="lottery-table-cell-4">{d.totalTickets.toLocaleString()}</Table.Cell>
												<Table.Cell class="lottery-table-head-2">
													<Badge variant={d.status === 'DRAWN' ? 'success' : 'secondary'}>
														{d.status === 'DRAWN' ? i18n.won() : i18n.rollover()}
													</Badge>
												</Table.Cell>
												<Table.Cell class="lottery-table-cell-4">{d.winnerUsername ? `@${d.winnerUsername}` : '—'}</Table.Cell>
												<Table.Cell class="lottery-table-cell-5">{d.winnerPrize ? formatValue(d.winnerPrize) : '—'}</Table.Cell>
											</Table.Row>
										{/each}
									{/if}
								</Table.Body>
							</Table.Root>
						</Card.Content>
					</Card.Root>
				</div>
			{/if}
		</Tabs.Content>

		<Tabs.Content value="weekly">
			{#if !wDraw}
				<div class="center-3">
					<p class="tone-muted">{i18n.loading_lottery()}</p>
				</div>
			{:else}
				<div class="card-content-3">
					<Card.Root>
						<Card.Content class="lottery-card-content">
							<p class="fine-print-6">
								{i18n.weekly_lottery()} ·
								{new Date(wDraw.drawDate)
									.toLocaleDateString(currentLocale(), {
										month: 'short',
										day: 'numeric',
										year: 'numeric',
										timeZone: 'UTC'
									})
									.toUpperCase()}
							</p>
							<p class="figure-4">{formatValue(wPool)}</p>
							<p class="note-9">{i18n.weekly_prize_pool()}</p>
							<Separator class="card-2" />
							<div class="grid-box-7">
								<div>
									<p class="figure-7">{weeklyCountdown}</p>
									<p class="fine-print">{i18n.draw_at()} {wDrawDateFull}</p>
								</div>
								<div>
									<p class="figure-6">{wDraw.totalTickets.toLocaleString()}</p>
									<p class="fine-print">{i18n.tickets_sold()}</p>
								</div>
							</div>
						</Card.Content>
					</Card.Root>

					<Card.Root>
						<Card.Header>
							<Card.Title>{i18n.prize_tiers()}</Card.Title>
						</Card.Header>
						<Card.Content class="lottery-card-content-2">
							<div class="bar-2">
								<span>{i18n.jackpot_all_6_numbers()}</span>
								<span class="copy-11">{i18n.n_50_of_prize_pool()}</span>
							</div>
							<div class="bar-2">
								<span>{i18n.n_2nd_prize_5_of_6()}</span>
								<span class="copy-12">{i18n.n_30_of_prize_pool()}</span>
							</div>
							<div class="bar-2">
								<span>{i18n.n_3rd_prize_4_of_6()}</span>
								<span class="copy-12">{i18n.n_20_of_prize_pool()}</span>
							</div>
							<p class="fine-print-7">{i18n.n_10_seeds_the_next_weeks_pool()}</p>
						</Card.Content>
					</Card.Root>

					<Card.Root>
						<Card.Header>
							<Card.Title>{i18n.pick_your_numbers()}</Card.Title>
							<Card.Description>
								{i18n.n_total_selected({ n: String(pickedNumbers.length), total: String(maxChosenNumbers) })}
								·
								{#if pickedNumbers.length >= baseNumbers}
									{pickedCombinations} {i18n.combinations()} · {formatValue(pickedTotalCost)}
								{:else}
									{formatValue(weeklyTicketPrice)} {i18n.each()}
								{/if}
							</Card.Description>
						</Card.Header>
						<Card.Content class="card-content-2">
							<div class="grid-box-8">
								{#each Array.from({ length: numbersMax }, (_, i) => i + 1) as n}
									{@const picked = pickedNumbers.includes(n)}
									<button
										class="lottery-button {picked
											? 'lottery-highlighted'
											: 'lottery-highlighted-2'} lottery-button-2"
										onclick={() => toggleNumber(n)}
										disabled={!picked && pickedNumbers.length >= maxChosenNumbers}
									>
										{n}
									</button>
								{/each}
							</div>

							<div class="inline-box-7">
								<Button
									variant="outline"
									size="sm"
									onclick={() => (pickedNumbers = [])}
									disabled={pickedNumbers.length === 0}
								>
									{i18n.clear()}
								</Button>
								{#if $USER_DATA}
									<Button
										size="sm"
										onclick={purchaseWeekly}
										disabled={weeklyPurchasing || pickedNumbers.length < baseNumbers}
									>
										<HugeiconsIcon icon={Ticket01Icon} class="" />
										{weeklyPurchasing ? i18n.purchasing() : i18n.buy_ticket()} ({formatValue(pickedTotalCost)})
									</Button>
								{:else}
									<Button size="sm" onclick={() => (shouldSignIn = true)}>{i18n.sign_in()}</Button>
								{/if}
							</div>

							<Separator />

							<div>
								<p class="copy-13">{i18n.buy_random_tickets()}</p>
								<div class="inline-box">
									<Input type="number" min="1" max="1000" step="1" bind:value={randomCount} class="lottery-input-2" />
									{#if $USER_DATA}
										<Button
											variant="outline"
											size="sm"
											onclick={purchaseRandomWeekly}
											disabled={weeklyPurchasing}
										>
											{weeklyPurchasing ? i18n.purchasing() : i18n.buy_random()}
										</Button>
										<span class="fine-print">
											{formatValue(Math.max(1, Math.floor(Number(randomCount))) * weeklyTicketPrice)}
										</span>
									{:else}
										<Button variant="outline" size="sm" onclick={() => (shouldSignIn = true)}>{i18n.sign_in()}</Button>
									{/if}
								</div>
							</div>
						</Card.Content>
					</Card.Root>

					{#if userWeeklyTickets.length > 0}
						<Card.Root>
							<Card.Header>
								<Card.Title>{i18n.your_tickets_this_draw_2()}</Card.Title>
							</Card.Header>
							<Card.Content>
								<button
									type="button"
									class="button-3"
									aria-expanded={ticketsExpanded}
									onclick={() => (ticketsExpanded = !ticketsExpanded)}
								>
									<span class="inline-box-10">
										<span class="copy-14">
											{userWeeklyTickets.length.toLocaleString()}
										</span>
										<span class="ellipsis-2">{i18n.n_tickets({ n: userWeeklyTickets.length.toLocaleString() })}</span>
									</span>
									<span class="fine-print-8">
										{ticketsExpanded ? i18n.hide_tickets() : i18n.view_tickets()}
									</span>
								</button>
								{#if ticketsExpanded}
									<div class="lottery-stack-2">
										{#each userWeeklyTickets as t}
											<div class="bar-7">
												<div class="inline-box-11">
													{#each t.numbers as n}
														<span class="copy-15">{n}</span>
													{/each}
												</div>
												{#if t.matchCount != null}
													<Badge variant={t.winnings ? 'success' : 'secondary'}>
														{t.matchCount} {i18n.matches()}
														{#if t.winnings} · {formatValue(t.winnings)}{/if}
													</Badge>
												{/if}
											</div>
										{/each}
									</div>
								{/if}
							</Card.Content>
						</Card.Root>
					{/if}

					{#if weeklyHistory.length > 0}
						<Card.Root>
							<Card.Header>
								<Card.Title>{i18n.past_weekly_draws()}</Card.Title>
							</Card.Header>
							<Card.Content>
								<Table.Root>
									<Table.Header>
										<Table.Row>
											<Table.Head class="lottery-table-head">{i18n.date()}</Table.Head>
											<Table.Head class="lottery-table-head-2">{i18n.drawn_numbers()}</Table.Head>
											<Table.Head class="lottery-table-head-2">{i18n.prize_pool()}</Table.Head>
											<Table.Head class="lottery-table-head-2">{i18n.jackpot()}</Table.Head>
											<Table.Head class="lottery-table-head-2">{i18n.n_5_of_6()}</Table.Head>
											<Table.Head class="lottery-table-head-3">{i18n.n_4_of_6()}</Table.Head>
										</Table.Row>
									</Table.Header>
									<Table.Body>
										{#each weeklyHistory as d (d.id)}
											<Table.Row>
												<Table.Cell class="lottery-table-cell-2">
													{new Date(d.drawDate).toLocaleDateString(currentLocale(), {
														month: 'short',
														day: 'numeric',
														year: 'numeric',
														timeZone: 'UTC'
													})}
												</Table.Cell>
												<Table.Cell class="lottery-table-head-2">
													<div class="inline-box-12">
														{#each d.drawnNumbers as n}
															<span class="copy-16">{n}</span>
														{/each}
													</div>
												</Table.Cell>
												<Table.Cell class="lottery-table-cell-3">{formatValue(d.prizePool)}</Table.Cell>
												<Table.Cell class="lottery-table-cell-4">{d.jackpotWinnersCount ?? 0}</Table.Cell>
												<Table.Cell class="lottery-table-cell-4">{d.match5WinnersCount ?? 0}</Table.Cell>
												<Table.Cell class="lottery-table-cell-6">{d.match4WinnersCount ?? 0}</Table.Cell>
											</Table.Row>
										{/each}
									</Table.Body>
								</Table.Root>
							</Card.Content>
						</Card.Root>
					{/if}
				</div>
			{/if}
		</Tabs.Content>

		<Tabs.Content value="news">
			<div class="card-content-2">
				<div>
					<h2 class="title-4">{i18n.lottery_news()}</h2>
					<p class="note">{i18n.history_of_all_daily_and_weekly()}</p>
				</div>

				{#if newsLoading}
					<div class="center-4">
						<p class="placeholder-2">{i18n.loading_lottery()}</p>
					</div>
				{:else if news.length === 0}
					<div class="center-4">
						<p class="tone-muted">{i18n.no_lottery_history_yet()}</p>
					</div>
				{:else}
					<div class="stack-3">
						{#each news as item (item.type + '-' + item.id)}
							<Card.Root>
								<Card.Content>
									<div class="column-3">
										<div class="inline-box-2">
											<Badge variant={item.type === 'daily' ? 'default' : 'secondary'}>
												{item.type === 'daily' ? i18n.daily() : i18n.weekly()}
											</Badge>
											<div>
												<p class="user-name">
													{new Date(item.drawDate).toLocaleDateString(currentLocale(), {
														weekday: 'short',
														month: 'short',
														day: 'numeric',
														year: 'numeric',
														timeZone: 'UTC'
													})}
												</p>
												<p class="fine-print">
													{i18n.totaltickets_tickets_prizepool_pool({ totalTickets: item.totalTickets.toLocaleString(), prizePool: formatValue(item.prizePool) })}
												</p>
											</div>
										</div>
										<div class="part-4">
											{#if item.type === 'daily'}
												{#if item.winnerUsername}
													<p class="copy-17">{i18n.winner_winnerusername({ winnerUsername: item.winnerUsername })}</p>
													{#if item.winnerPrize}
														<p class="copy-18">{formatValue(item.winnerPrize)}</p>
													{/if}
												{:else}
													<p class="note">{i18n.rollover()}</p>
												{/if}
											{:else if item.drawnNumbers}
												<div class="inline-box-13">
													{#each item.drawnNumbers as n}
														<span class="copy-19">{n}</span>
													{/each}
												</div>
												<p class="fine-print">
													{i18n.jackpot()}: {item.jackpotWinnersCount ?? 0} ·
													{i18n.n_5_of_6()}: {item.match5WinnersCount ?? 0} ·
													{i18n.n_4_of_6()}: {item.match4WinnersCount ?? 0}
												</p>
											{:else}
												<p class="note">{i18n.rollover()}</p>
											{/if}
											<Badge
												variant={item.status === 'DRAWN' ? 'success' : item.status === 'ROLLED_OVER' ? 'secondary' : 'outline'}
												class="lottery-badge"
											>
												{item.status === 'DRAWN' ? i18n.won() : i18n.rollover()}
											</Badge>
										</div>
									</div>
								</Card.Content>
							</Card.Root>
						{/each}
					</div>
				{/if}
			</div>
		</Tabs.Content>
	</Tabs.Root>
</div>

<style>
	.header-2 {
		margin-bottom: 1.5rem;
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
	}

	.title-3 {
		margin-bottom: 0.25rem;
	}

	.note-8 {
		max-width: 42rem;
		color: var(--muted-foreground);
	}

	.center-3 {
		display: flex;
		height: 15rem;
		align-items: center;
		justify-content: center;
	}

	:global(.lottery-card-content) {
		padding-top: 2rem;
		text-align: center;
	}

	.fine-print-6 {
		margin-bottom: 0.5rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 700;
		color: var(--muted-foreground);
	}

	.figure-4 {
		margin-block: 0.5rem;
		font-size: 3rem;
		line-height: 1;
		font-weight: 700;
		letter-spacing: -0.025em;
	}

	@media (width >= 40rem) {
		.figure-4 {
			font-size: 3.75rem;
			line-height: 1;
		}
	}

	.note-9 {
		margin-bottom: 1.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.grid-box-5 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.figure-5 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
		color: var(--success);
	}

	.figure-6 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.figure-7 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.grid-box-6 {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 48rem) {
		.grid-box-6 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	:global(.lottery-stack) {
		max-width: 20rem;
	}

	:global(:where(.lottery-stack > :not(:last-child))) {
		margin-bottom: 1rem;
	}

	.label-2 {
		margin-bottom: 0.25rem;
		display: block;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	:global(.lottery-input) {
		width: 10rem;
	}

	.spaced-5 {
		padding-block: 1rem;
	}

	.inline-box-9 {
		display: flex;
		max-width: 20rem;
		gap: 0.5rem;
	}

	.spaced-6 {
		padding-block: 0.5rem;
	}

	:global(.lottery-table-head) {
		padding-block: 0.75rem;
		padding-right: 0.75rem;
		padding-left: 0;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-head) {
			padding-right: 1rem;
		}
	}

	:global(.lottery-table-head-2) {
		padding-inline: 0.75rem;
		padding-block: 0.75rem;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-head-2) {
			padding-inline: 1rem;
		}
	}

	:global(.lottery-table-head-3) {
		padding-block: 0.75rem;
		padding-right: 0;
		padding-left: 0.75rem;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-head-3) {
			padding-left: 1rem;
		}
	}

	:global(.lottery-table-cell) {
		padding-inline: 1rem;
		padding-block: 3rem;
		text-align: center;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		:global(.lottery-table-cell) {
			padding-inline: 1.5rem;
		}
	}

	:global(.lottery-table-cell-2) {
		padding-block: 0.75rem;
		padding-right: 0.75rem;
		padding-left: 0;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-cell-2) {
			padding-right: 1rem;
		}
	}

	:global(.lottery-table-cell-3) {
		padding-inline: 0.75rem;
		padding-block: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-cell-3) {
			padding-inline: 1rem;
		}
	}

	:global(.lottery-table-cell-4) {
		padding-inline: 0.75rem;
		padding-block: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-cell-4) {
			padding-inline: 1rem;
		}
	}

	:global(.lottery-table-cell-5) {
		padding-block: 0.75rem;
		padding-right: 0;
		padding-left: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-variant-numeric: tabular-nums;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-cell-5) {
			padding-left: 1rem;
		}
	}

	.grid-box-7 {
		display: grid;
		grid-template-columns: repeat(1, minmax(0, 1fr));
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.grid-box-7 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	:global(.lottery-card-content-2) {
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(:where(.lottery-card-content-2 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.copy-11 {
		color: var(--warning);
		font-variant-numeric: tabular-nums;
	}

	.copy-12 {
		color: var(--info);
		font-variant-numeric: tabular-nums;
	}

	.fine-print-7 {
		padding-top: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.grid-box-8 {
		display: grid;
		grid-template-columns: repeat(10, minmax(0, 1fr));
		gap: 0.25rem;
	}

	:global(.lottery-button) {
		border-radius: 0.25rem;
		padding-block: 0.375rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-variant-numeric: tabular-nums;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.lottery-button-2:disabled) {
		cursor: not-allowed;
		opacity: 40%;
	}

	.copy-13 {
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	:global(.lottery-input-2) {
		width: 6rem;
	}

	.button-3 {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		border-color: var(--border);
		padding: 0.75rem;
		text-align: left;
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-3:hover {
			background-color: color-mix(in oklab, var(--accent) 40%, transparent);
		}
	}

	.inline-box-10 {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.copy-14 {
		border-radius: 0.25rem;
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 700;
		color: var(--primary);
		font-variant-numeric: tabular-nums;
	}

	.fine-print-8 {
		flex-shrink: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.lottery-stack-2) {
		margin-top: 0.75rem;
		max-height: 24rem;
		overflow-y: auto;
		padding-right: 0.25rem;
	}

	:global(:where(.lottery-stack-2 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	.inline-box-11 {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}

	.copy-15 {
		border-radius: 0.25rem;
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
		padding-inline: 0.375rem;
		padding-block: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--primary);
		font-variant-numeric: tabular-nums;
	}

	.inline-box-12 {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		padding-block: 0.125rem;
	}

	.copy-16 {
		border-radius: 0.25rem;
		background-color: var(--primary);
		padding-inline: 0.25rem;
		padding-block: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--primary-foreground);
		font-variant-numeric: tabular-nums;
	}

	:global(.lottery-table-cell-6) {
		padding-block: 0.75rem;
		padding-right: 0;
		padding-left: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	@media (width >= 40rem) {
		:global(.lottery-table-cell-6) {
			padding-left: 1rem;
		}
	}

	.title-4 {
		font-size: 1.25rem;
		line-height: 1.4;
		font-weight: 700;
	}

	.center-4 {
		display: flex;
		height: 10rem;
		align-items: center;
		justify-content: center;
	}

	.placeholder-2 {
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		color: var(--muted-foreground);
	}

	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.column-3 {
			flex-direction: row;
			align-items: flex-start;
			justify-content: space-between;
		}
	}

	.copy-17 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--success);
	}

	.copy-18 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-variant-numeric: tabular-nums;
	}

	.inline-box-13 {
		margin-bottom: 0.25rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.125rem;
	}

	.copy-19 {
		border-radius: 0.25rem;
		background-color: var(--primary);
		padding-inline: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--primary-foreground);
		font-variant-numeric: tabular-nums;
	}

	:global(.lottery-badge) {
		margin-top: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.state {
		font-weight: 700;
		color: var(--success);
		font-variant-numeric: tabular-nums;
	}

	.state-2 {
		font-variant-numeric: tabular-nums;
	}

	:global(.lottery-highlighted) {
		background-color: var(--primary);
		font-weight: 700;
		color: var(--primary-foreground);
	}

	:global(.lottery-highlighted-2) {
		background-color: var(--muted);
	}

	@media (hover: hover) {
		:global(.lottery-highlighted-2:hover) {
			background-color: color-mix(in oklab, var(--muted) 80%, transparent);
		}
	}
</style>
