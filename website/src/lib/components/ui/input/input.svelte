<script lang="ts">
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	type InputType = Exclude<HTMLInputTypeAttribute, 'file'>;

	type Props = WithElementRef<
		Omit<HTMLInputAttributes, 'type'> &
			({ type: 'file'; files?: FileList } | { type?: InputType; files?: undefined })
	>;

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		class: className,
		...restProps
	}: Props = $props();
</script>

{#if type === 'file'}
	<input
		bind:this={ref}
		data-slot="input"
		class={cn(
			'input-field',
			'input-field-2',
			'input-field-3',
			className
		)}
		type="file"
		bind:files
		bind:value
		{...restProps}
	/>
{:else}
	<input
		bind:this={ref}
		data-slot="input"
		class={cn(
			'input-field-4',
			'input-field-2',
			'input-field-3',
			className
		)}
		{type}
		bind:value
		{...restProps}
	/>
{/if}

<style>
	@layer ui {
		:global(.input-field) {
			display: flex;
			height: 2.5rem;
			width: 100%;
			min-width: 0;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			border-color: var(--input);
			background-color: transparent;
			padding-inline: 0.75rem;
			padding-block: 0.5rem;
			font-size: 0.875rem;
			line-height: 1.4286;
			font-weight: 500;
			transition-property: color,box-shadow;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
			outline-style: none;
		}

		:global(.input-field *::selection) {
			background-color: var(--primary);
			color: var(--primary-foreground);
		}

		:global(.input-field::selection) {
			background-color: var(--primary);
			color: var(--primary-foreground);
		}

		:global(.input-field::placeholder) {
			color: var(--muted-foreground);
		}

		:global(.input-field:disabled) {
			cursor: not-allowed;
			opacity: 50%;
		}

		@media (width >= 48rem) {
			:global(.input-field) {
				font-size: 0.875rem;
				line-height: 1.4286;
			}
		}

		:global(.input-field-2:focus-visible) {
			border-color: var(--ring);
			box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
		}

		:global(.input-field-3[aria-invalid="true"]) {
			border-color: var(--destructive);
		}

		:global(.input-field-4) {
			display: flex;
			height: 2.5rem;
			width: 100%;
			min-width: 0;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			border-color: var(--input);
			background-color: var(--background);
			padding-inline: 0.75rem;
			padding-block: 0.25rem;
			font-size: 1rem;
			line-height: 1.5;
			transition-property: color,box-shadow;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
			outline-style: none;
		}

		:global(.input-field-4 *::selection) {
			background-color: var(--primary);
			color: var(--primary-foreground);
		}

		:global(.input-field-4::selection) {
			background-color: var(--primary);
			color: var(--primary-foreground);
		}

		:global(.input-field-4::placeholder) {
			color: var(--muted-foreground);
		}

		:global(.input-field-4:disabled) {
			cursor: not-allowed;
			opacity: 50%;
		}

		@media (width >= 48rem) {
			:global(.input-field-4) {
				font-size: 0.875rem;
				line-height: 1.4286;
			}
		}
	}
</style>
