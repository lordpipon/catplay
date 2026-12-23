<script lang="ts">
	import { Tabs as TabsPrimitive } from "bits-ui";
	import { cn } from "$lib/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: TabsPrimitive.TriggerProps = $props();
</script>

<TabsPrimitive.Trigger
	bind:ref
	data-slot="tabs-trigger"
	class={cn(
		"tabs-trigger",
		"tabs-trigger-2",
		"tabs-trigger-3",
		"tabs-trigger-4",
		className
	)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.tabs-trigger) {
			position: relative;
			display: inline-flex;
			height: calc(100% - 1px);
			flex: 1;
			align-items: center;
			justify-content: center;
			gap: 0.375rem;
			border-radius: 9999px;
			border-style: solid;
			border-width: 1px;
			border-color: transparent;
			padding-inline: 0.75rem;
			padding-block: 0.25rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			font-weight: 700;
			white-space: nowrap;
			color: color-mix(in oklab, var(--foreground) 72%, transparent);
			transition-property: all;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		:global(.tabs-trigger:is(:where(.group\/tabs)[data-orientation="vertical"] *)) {
			width: 100%;
			justify-content: flex-start;
		}

		@media (hover: hover) {
			:global(.tabs-trigger:hover) {
				color: var(--foreground);
			}
		}

		:global(.tabs-trigger:focus-visible) {
			border-color: var(--ring);
			box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
			outline-style: solid;
			outline-width: 1px;
			outline-color: var(--ring);
		}

		:global(.tabs-trigger:disabled) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.tabs-trigger:is(.dark *)) {
			color: var(--muted-foreground);
		}

		@media (hover: hover) {
			:global(.tabs-trigger:is(.dark *):hover) {
				color: var(--foreground);
			}
		}

		:global(:is(.tabs-trigger:is(:where(.group\/tabs-list)[data-variant="default"] *):where([data-state="active"]), .tabs-trigger:is(:where(.group\/tabs-list)[data-variant="default"] *):where([data-active]:not([data-active="false"])))) {
			box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
		}

		:global(:is(.tabs-trigger:is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-state="active"]), .tabs-trigger:is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-active]:not([data-active="false"])))) {
			box-shadow: none;
		}

		:global(.tabs-trigger svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.tabs-trigger svg)) {
			width: 1rem;
			height: 1rem;
		}

		:global(.tabs-trigger-2:is(:where(.group\/tabs-list)[data-variant="line"] *)) {
			background-color: transparent;
		}

		:global(:is(.tabs-trigger-2:is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-state="active"]), .tabs-trigger-2:is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-active]:not([data-active="false"])))) {
			background-color: transparent;
		}

		:global(:is(.tabs-trigger-2:is(.dark *):is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-state="active"]), .tabs-trigger-2:is(.dark *):is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-active]:not([data-active="false"])))) {
			border-color: transparent;
			background-color: transparent;
		}

		:global(:is(.tabs-trigger-3:where([data-state="active"]), .tabs-trigger-3:where([data-active]:not([data-active="false"])))) {
			background-color: var(--card);
			color: var(--primary);
		}

		:global(:is(.tabs-trigger-3:is(.dark *):where([data-state="active"]), .tabs-trigger-3:is(.dark *):where([data-active]:not([data-active="false"])))) {
			border-color: color-mix(in oklab, var(--primary) 30%, transparent);
			background-color: color-mix(in oklab, var(--primary) 15%, transparent);
			color: var(--primary);
		}

		:global(.tabs-trigger-4::after) {
			position: absolute;
			background-color: var(--foreground);
			opacity: 0%;
			content: "";
			transition-property: opacity;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		:global(.tabs-trigger-4:is(:where(.group\/tabs)[data-orientation="horizontal"] *)::after) {
			inset-inline: 0;
			bottom: -5px;
			content: "";
			height: 0.125rem;
		}

		:global(.tabs-trigger-4:is(:where(.group\/tabs)[data-orientation="vertical"] *)::after) {
			inset-block: 0;
			right: -0.25rem;
			content: "";
			width: 0.125rem;
		}

		:global(:is(.tabs-trigger-4:is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-state="active"]), .tabs-trigger-4:is(:where(.group\/tabs-list)[data-variant="line"] *):where([data-active]:not([data-active="false"])))::after) {
			content: "";
			opacity: 100%;
		}
	}
</style>
