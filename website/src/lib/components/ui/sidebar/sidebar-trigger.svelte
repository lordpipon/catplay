<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { PanelLeftIcon } from '@hugeicons/core-free-icons';
	import { Button } from '$lib/components/ui/button/index.js';
	import { cn } from '$lib/utils.js';
	import type { ComponentProps } from 'svelte';
	import { useSidebar } from './context.svelte.js';

	let {
		ref = $bindable(null),
		class: className,
		onclick,
		...restProps
	}: ComponentProps<typeof Button> & {
		onclick?: (e: MouseEvent) => void;
	} = $props();

	const sidebar = useSidebar();
</script>

<Button
	data-sidebar="trigger"
	data-slot="sidebar-trigger"
	variant="ghost"
	size="icon"
	class={cn('sidebar-trigger-button', className)}
	type="button"
	onclick={(e) => {
		onclick?.(e);
		sidebar.toggle();
	}}
	{...restProps}
>
	<HugeiconsIcon icon={PanelLeftIcon} />
	<span class="sr-only">{m.toggle_sidebar()}</span>
</Button>

<style>
	@layer components {
		:global(.sidebar-trigger-button) {
			width: 1.75rem;
			height: 1.75rem;
		}
	}
</style>
