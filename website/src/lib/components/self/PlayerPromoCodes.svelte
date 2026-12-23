<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '$lib/paraglide/messages';
	import { currentLocale, translateText } from '$lib/i18n';
	import * as Select from '$lib/components/ui/select';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import Codeblock from './Codeblock.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { CancelCircleIcon, Loading03Icon } from '@hugeicons/core-free-icons';
	import { PORTFOLIO_DATA, fetchPortfolioData } from '$lib/stores/portfolio-data';
	import { haptic } from '$lib/stores/haptics';
	import { PLAYER_PROMO } from '$lib/data/player-promo';
	import { formatDate, formatQuantity, formatValue } from '$lib/utils';

	interface MyCode {
		id: number;
		code: string;
		rewardAmount: number;
		coinSymbol: string | null;
		maxUses: number;
		usedCount: number;
		isActive: boolean;
		expiresAt: string;
	}

	let { view }: { view: 'create' | 'list' } = $props();

	const CASH = '$';

	// A coin can't be called "$", so one list covers cash and every holding.
	let source = $state(CASH);
	let amount = $state('');
	let maxUses = $state('1');
	let validHours = $state(String(PLAYER_PROMO.DEFAULT_VALID_HOURS));
	let loaded = $state(false);
	let saving = $state(false);
	let errorText = $state('');
	let newCode = $state('');
	let codes = $state<MyCode[]>([]);

	let balance = $derived($PORTFOLIO_DATA?.baseCurrencyBalance ?? 0);
	let holdings = $derived($PORTFOLIO_DATA?.coinHoldings ?? []);
	let holding = $derived(holdings.find((h) => h.symbol === source));
	let available = $derived(source === CASH ? balance : (holding?.quantity ?? 0));
	let each = $derived(Number(amount) || 0);
	let uses = $derived(Number(maxUses) || 0);
	let eachValue = $derived(source === CASH ? each : each * (holding?.currentPrice ?? 0));

	let problem = $derived.by(() => {
		if (each <= 0) return '';
		if (each > available) return source === CASH ? m.insufficient_funds() : m.insufficient_coins();
		if (eachValue < PLAYER_PROMO.MIN_VALUE) return m.promo_min_value();
		if (!Number.isInteger(uses) || uses < 1 || uses > PLAYER_PROMO.MAX_USES) {
			return m.promo_uses_range();
		}
		return '';
	});
	let canCreate = $derived(each > 0 && uses > 0 && !problem && !saving);

	const describe = (value: number, symbol: string | null) =>
		symbol ? `${formatQuantity(value)} *${symbol}` : formatValue(value);

	function duration(hours: number) {
		const days = hours >= 24;
		return new Intl.NumberFormat(currentLocale(), {
			style: 'unit',
			unit: days ? 'day' : 'hour',
			unitDisplay: 'long'
		}).format(days ? hours / 24 : hours);
	}

	/** Why a code no longer works, or nothing while it still does. */
	function ended(item: MyCode) {
		if (item.usedCount >= item.maxUses) return m.promo_used_up();
		if (!item.isActive) return m.promo_off();
		if (new Date(item.expiresAt) <= new Date()) return m.promo_expired();
		return '';
	}

	async function loadCodes() {
		const response = await fetch('/api/promo/mine').catch(() => null);
		if (response?.ok) codes = (await response.json()).codes;
		loaded = true;
	}

	async function send(method: 'POST' | 'DELETE', body: object) {
		saving = true;
		errorText = '';
		try {
			const response = await fetch('/api/promo/mine', {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.error || result.message);
			haptic.trigger('success');
			if (view === 'list') await loadCodes();
			return result;
		} catch (e) {
			errorText = translateText((e as Error).message);
			haptic.trigger('error');
		} finally {
			saving = false;
		}
	}

	async function create(event: Event) {
		event.preventDefault();
		if (!canCreate) return;
		newCode = '';
		const result = await send('POST', {
			type: source === CASH ? 'CASH' : 'COIN',
			coinSymbol: source === CASH ? undefined : source,
			amount: each,
			maxUses: uses,
			validHours: Number(validHours)
		});
		if (result) {
			newCode = result.code;
			amount = '';
		}
	}

	onMount(() => {
		if (view === 'list') loadCodes();
		else fetchPortfolioData();
	});
</script>

{#if view === 'create'}
	<form onsubmit={create} class="promo-form">
		<div class="stack">
			<Label for="promo-source">{m.type()}</Label>
			<Select.Root type="single" bind:value={source} onValueChange={() => (amount = '')}>
				<Select.Trigger id="promo-source" class="button">
					{source === CASH ? m.cash() : `*${source}`}
				</Select.Trigger>
				<Select.Content>
					<Select.Item value={CASH} label={m.cash()}>{m.cash()}</Select.Item>
					{#each holdings as item (item.symbol)}
						<Select.Item value={item.symbol} label="*{item.symbol}">
							{m.symbol_quantity_available({
								symbol: item.symbol,
								quantity: formatQuantity(item.quantity)
							})}
						</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>

		<div class="fields">
			<div class="stack">
				<Label for="promo-amount">{m.promo_reward_each()}</Label>
				<Input
					id="promo-amount"
					type="number"
					inputmode="decimal"
					step="any"
					min="0"
					bind:value={amount}
					placeholder="0.00"
					aria-describedby="promo-available"
				/>
			</div>
			<div class="stack">
				<Label for="promo-uses">{m.promo_max_uses()}</Label>
				<Input
					id="promo-uses"
					type="number"
					inputmode="numeric"
					step="1"
					min="1"
					max={PLAYER_PROMO.MAX_USES}
					bind:value={maxUses}
				/>
			</div>
		</div>
		<p id="promo-available" class="hint">
			{source === CASH
				? m.available_balance({ balance: balance.toFixed(2) })
				: m.available_shares({ shares: `${formatQuantity(available)} ${source}` })}
			{#if each > 0 && uses > 0}
				· {m.promo_total({ total: describe(each * uses, source === CASH ? null : source) })}
			{/if}
		</p>

		<div class="stack">
			<Label for="promo-validity">{m.promo_validity()}</Label>
			<Select.Root type="single" bind:value={validHours}>
				<Select.Trigger id="promo-validity" class="button"
					>{duration(Number(validHours))}</Select.Trigger
				>
				<Select.Content>
					{#each PLAYER_PROMO.VALID_HOURS as hours (hours)}
						<Select.Item value={String(hours)} label={duration(hours)}
							>{duration(hours)}</Select.Item
						>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>

		<div aria-live="polite" class="live">
			{#if problem || errorText}
				<Alert variant="destructive">
					<HugeiconsIcon icon={CancelCircleIcon} class="icon-16" />
					<AlertDescription>{problem || errorText}</AlertDescription>
				</Alert>
			{:else if newCode}
				<p class="ready">{m.promo_ready()}</p>
				<Codeblock text={newCode} />
			{/if}
		</div>

		<Button type="submit" disabled={!canCreate}>
			{#if saving}<HugeiconsIcon icon={Loading03Icon} class="icon" />{/if}
			{m.promo_create_button()}
		</Button>
	</form>
{:else if codes.length > 0}
	{#if errorText}<p role="alert" class="hint">{errorText}</p>{/if}
	<!-- Focusable so the arrow keys can scroll it. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<ul tabindex="0" aria-label={m.promo_mine()}>
		{#each codes as item (item.id)}
			{@const reason = ended(item)}
			<li>
				<div class="details">
					<Codeblock text={item.code} displayOnly={!!reason} />
					<span class="hint">
						{describe(item.rewardAmount, item.coinSymbol)} · {m.promo_uses({
							used: item.usedCount,
							max: item.maxUses
						})}
					</span>
					<span class="hint">{m.promo_valid_until({ date: formatDate(item.expiresAt) })}</span>
				</div>
				{#if reason}
					<span class="hint">{reason}</span>
				{:else}
					<Button
						variant="outline"
						size="sm"
						disabled={saving}
						aria-label={`${m.promo_turn_off()}: ${item.code}`}
						onclick={() => send('DELETE', { id: item.id })}
					>
						{m.promo_turn_off()}
					</Button>
				{/if}
			</li>
		{/each}
	</ul>
{:else if loaded}
	<p class="hint">{m.promo_none()}</p>
{/if}

<style>
	.promo-form {
		display: grid;
		gap: 1rem;
	}

	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		align-items: end;
		gap: 0.75rem;
	}

	.hint {
		font-size: 0.8125rem;
		line-height: 1.4;
		color: var(--muted-foreground);
	}

	.live {
		display: grid;
		gap: 0.5rem;
	}

	.live:empty {
		display: none;
	}

	.ready {
		font-size: 0.875rem;
		font-weight: 600;
	}

	ul {
		max-height: min(26rem, 55dvh);
		overflow-y: auto;
	}

	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding-block: 0.625rem;
		border-bottom: 1px solid var(--border);
	}

	li:last-child {
		border-bottom: 0;
	}

	.details {
		display: grid;
		gap: 0.25rem;
		min-width: 0;
	}
</style>
