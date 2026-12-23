<script lang="ts" module>
	import { cn, variants, type VariantProps, type WithElementRef } from '$lib/utils.js';

	export const alertVariants = variants({
		base: 'alert-base',
		variants: {
			variant: {
				default: 'alert-default',
				destructive:
					'alert-destructive'
			}
		},
		defaultVariants: {
			variant: 'default'
		}
	});

	export type AlertVariant = VariantProps<typeof alertVariants>['variant'];
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: AlertVariant;
	} = $props();
</script>

<div
	bind:this={ref}
	data-slot="alert"
	class={cn(alertVariants({ variant }), className)}
	{...restProps}
	role="alert"
>
	{@render children?.()}
</div>

<style>
	@layer ui {
		:global(.alert-base) {
			position: relative;
			display: grid;
			width: 100%;
			grid-template-columns: 0 1fr;
			align-items: flex-start;
			row-gap: 0.125rem;
			border-radius: var(--radius-md);
			border-style: solid;
			border-width: 1px;
			padding-inline: 1rem;
			padding-block: 0.75rem;
			font-size: 0.875rem;
			line-height: 1.4286;
		}

		:global(.alert-base:has(>svg)) {
			grid-template-columns: calc(var(--spacing) * 4) 1fr;
			column-gap: 0.75rem;
		}

		:global(.alert-base>svg) {
			width: 1rem;
			height: 1rem;
			translate: 0 0.125rem;
			color: currentcolor;
		}

		:global(.alert-default) {
			background-color: var(--card);
			color: var(--card-foreground);
		}

		:global(.alert-destructive) {
			background-color: var(--card);
			color: var(--destructive);
		}

		:global(:is(.alert-destructive > *)[data-slot="alert-description"]) {
			color: color-mix(in oklab, var(--destructive) 90%, transparent);
		}

		:global(.alert-destructive>svg) {
			color: currentcolor;
		}
	}
</style>
