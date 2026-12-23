<script lang="ts">
	import { Switch as SwitchPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		checked = $bindable(false),
		...restProps
	}: WithoutChildrenOrChild<SwitchPrimitive.RootProps> = $props();
</script>

<SwitchPrimitive.Root
	bind:ref
	bind:checked
	data-slot="switch"
	class={cn(
		'peer switch',
		className
	)}
	{...restProps}
>
	<SwitchPrimitive.Thumb
		data-slot="switch-thumb"
		class={cn(
			'switch-thumb'
		)}
	/>
</SwitchPrimitive.Root>

<style>
	@layer ui {
		:global(.switch) {
			display: inline-flex;
			height: 1.15rem;
			width: 2rem;
			flex-shrink: 0;
			align-items: center;
			border-radius: 9999px;
			border-style: solid;
			border-width: 1px;
			border-color: transparent;
			box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
			transition-property: all;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
			outline-style: none;
		}

		:global(.switch:focus-visible) {
			border-color: var(--ring);
			box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent), 0 1px 2px 0 rgb(0 0 0 / 0.05);
		}

		:global(.switch:disabled) {
			cursor: not-allowed;
			opacity: 50%;
		}

		:global(.switch[data-state="checked"]) {
			background-color: var(--primary);
		}

		:global(.switch[data-state="unchecked"]) {
			background-color: var(--input);
		}

		:global(.switch:is(.dark *)[data-state="unchecked"]) {
			background-color: color-mix(in oklab, var(--input) 80%, transparent);
		}

		:global(.switch-thumb) {
			pointer-events: none;
			display: block;
			width: 1rem;
			height: 1rem;
			border-radius: 9999px;
			background-color: var(--background);
			box-shadow: 0 0 0 0 currentcolor;
			transition-property: transform, translate, scale, rotate;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		:global(.switch-thumb[data-state="checked"]) {
			translate: calc(100% - 2px) 0;
		}

		:global(.switch-thumb[data-state="unchecked"]) {
			translate: 0 0;
		}

		:global(.switch-thumb:is(.dark *)[data-state="checked"]) {
			background-color: var(--primary-foreground);
		}

		:global(.switch-thumb:is(.dark *)[data-state="unchecked"]) {
			background-color: var(--foreground);
		}
	}
</style>
