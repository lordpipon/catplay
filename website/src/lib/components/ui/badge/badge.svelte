<script lang="ts" module>
	import { cn, variants, type VariantProps, type WithElementRef } from '$lib/utils.js';

	export const badgeVariants = variants({
		base: 'badge-base',
		variants: {
			variant: {
				default: 'badge-default',
				secondary:
					'badge-secondary',
				destructive:
					'badge-destructive',
				fire: 'badge-fire',
				outline: 'badge-outline',
				success: 'badge-success'
			}
		},
		defaultVariants: {
			variant: 'default'
		}
	});

	export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	

	let {
		ref = $bindable(null),
		href,
		class: className,
		variant = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		variant?: BadgeVariant;
	} = $props();
</script>

<svelte:element
	this={href ? 'a' : 'span'}
	bind:this={ref}
	data-slot="badge"
	{href}
	class={cn(badgeVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>

<style>
	@layer ui {
		:global(.badge-base) {
			display: inline-flex;
			width: fit-content;
			flex-shrink: 0;
			align-items: center;
			justify-content: center;
			gap: 0.25rem;
			overflow: hidden;
			border-radius: 9999px;
			border-style: solid;
			border-width: 1px;
			padding-inline: 0.5rem;
			padding-block: 0.125rem;
			font-size: 0.75rem;
			line-height: 1.3333;
			font-weight: 700;
			white-space: nowrap;
			transition-property: color,box-shadow;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
		}

		:global(.badge-base:focus-visible) {
			border-color: var(--ring);
			box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
		}

		:global(.badge-base[aria-invalid="true"]) {
			border-color: var(--destructive);
		}

		:global(.badge-base>svg) {
			pointer-events: none;
			width: 0.75rem;
			height: 0.75rem;
		}

		:global(.badge-default) {
			border-color: transparent;
			background-color: var(--primary);
			color: var(--primary-foreground);
		}

		@media (hover: hover) {
			:global(a.badge-default:hover) {
				background-color: color-mix(in oklab, var(--primary) 90%, transparent);
			}
		}

		:global(.badge-secondary) {
			border-color: transparent;
			background-color: var(--secondary);
			color: var(--secondary-foreground);
		}

		@media (hover: hover) {
			:global(a.badge-secondary:hover) {
				background-color: color-mix(in oklab, var(--secondary) 90%, transparent);
			}
		}

		:global(.badge-destructive) {
			border-color: color-mix(in oklab, var(--destructive) 30%, transparent);
			background-color: color-mix(in oklab, var(--destructive) 15%, transparent);
			color: var(--destructive);
		}

		:global(.badge-fire) {
			border-color: transparent;
			background-color: var(--primary);
			color: var(--primary-foreground);
		}

		:global(.badge-outline) {
			color: var(--foreground);
		}

		@media (hover: hover) {
			:global(a.badge-outline:hover) {
				background-color: var(--accent);
				color: var(--accent-foreground);
			}
		}

		:global(.badge-success) {
			border-color: color-mix(in oklab, var(--success) 30%, transparent);
			background-color: color-mix(in oklab, var(--success) 15%, transparent);
			color: var(--success);
		}
	}
</style>
