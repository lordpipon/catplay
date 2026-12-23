<script>
	import { m } from '$lib/paraglide/messages';
	import { scale } from 'svelte/transition';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Tick01Icon, Copy01Icon } from '@hugeicons/core-free-icons';
	import { Button } from '../ui/button';

	const { text = '', displayOnly = false } = $props();
	let isSuccess = $state(false);

	async function copyToClipboard() {
		try {
			await navigator.clipboard.writeText(text);
			isSuccess = true;
			setTimeout(() => {
				isSuccess = false;
			}, 2000);
		} catch (err) {
			console.error('Failed to copy text:', err);
		}
	}
</script>

<div class="inline-box-9">
	<code class="code">
		{text}
	</code>

	{#if !displayOnly}
		<Button
			variant="ghost"
			size="sm"
			class="codeblock-button"
			onclick={copyToClipboard}
			aria-label={m.copy_to_clipboard()}
		>
			{#if isSuccess}
				<div in:scale|fade={{ duration: 150 }}>
					<HugeiconsIcon icon={Tick01Icon} class="" />
				</div>
			{:else}
				<div in:scale|fade={{ duration: 150 }}>
					<HugeiconsIcon icon={Copy01Icon} class="" />
				</div>
			{/if}
		</Button>
	{/if}
</div>

<style>
	.inline-box-9 {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.5rem;
		overflow: hidden;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
	}

	.code {
		display: block;
		flex-grow: 1;
		overflow-x: auto;
		padding: 0.75rem;
		font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
		font-size: 0.875rem;
		line-height: 1.4286;
		white-space: pre-wrap;
	}

	:global(.codeblock-button) {
		margin-right: 0.25rem;
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		padding: 0;
	}

	@media (hover: hover) {
		:global(.codeblock-button:hover) {
			background-color: color-mix(in oklab, var(--primary) 15%, transparent);
		}
	}
</style>
