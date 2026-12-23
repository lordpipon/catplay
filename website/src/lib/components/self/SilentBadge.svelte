<script lang="ts">
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { HugeiconsIcon } from '@hugeicons/svelte';

	interface Props {
		icon: any;
		text: string;
		class?: string;
	}

	let { icon: Icon, text, class: className }: Props = $props();

	const isImagePath = $derived(typeof Icon === 'string');
</script>

<Tooltip.Root>
	<Tooltip.Trigger aria-label={text}>
		<div class="silent-badge-spaced {className}">
			{#if isImagePath}
				<img src={Icon} alt="" class="icon-16" />
			{:else}
				<HugeiconsIcon icon={Icon} class="icon-16" />
			{/if}
		</div>
	</Tooltip.Trigger>
	<Tooltip.Content
		class="silent-badge-tooltip-content"
		arrowClasses="silent-badge-tooltip-content-2"
	>
		<p>{text}</p>
	</Tooltip.Content>
</Tooltip.Root>

<style>
	@layer components {
		:global(.silent-badge-spaced) {
			cursor: pointer;
			border-radius: 9999px;
			padding: 0.25rem;
			opacity: 80%;
		}

		@media (hover: hover) {
			:global(.silent-badge-spaced:hover) {
				opacity: 100%;
			}
		}
	}

	:global(.silent-badge-tooltip-content) {
		background-color: var(--secondary);
		color: var(--secondary-foreground);
		box-shadow: 0 0 0 1px var(--border);
	}

	:global(.silent-badge-tooltip-content-2) {
		background-color: var(--secondary);
	}
</style>
