<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from '$lib/utils.js';
	import type { HTMLTextareaAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		value = $bindable(),
		class: className,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLTextareaAttributes>> = $props();
</script>

<textarea
	bind:this={ref}
	data-slot="textarea"
	class={cn(
		'textarea-field',
		className
	)}
	bind:value
	{...restProps}
></textarea>

<style>
	@layer ui {
		:global(.textarea-field) {
			display: flex;
			field-sizing: content;
			min-height: 4rem;
			width: 100%;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			border-color: var(--input);
			background-color: var(--card);
			padding-inline: 0.75rem;
			padding-block: 0.5rem;
			font-size: 1rem;
			line-height: 1.5;
			transition-property: color,box-shadow;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
			outline-style: none;
		}

		:global(.textarea-field::placeholder) {
			color: var(--muted-foreground);
		}

		:global(.textarea-field:focus-visible) {
			border-color: var(--ring);
			box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
		}

		:global(.textarea-field:disabled) {
			cursor: not-allowed;
			opacity: 50%;
		}

		:global(.textarea-field[aria-invalid="true"]) {
			border-color: var(--destructive);
		}

		@media (width >= 48rem) {
			:global(.textarea-field) {
				font-size: 0.875rem;
				line-height: 1.4286;
			}
		}
	}
</style>
