<script lang="ts" module>
	import { cn, variants, type VariantProps, type WithElementRef } from '$lib/utils.js';
	
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

	export const buttonVariants = variants({
		base: "button-base",
		variants: {
			variant: {
				default:
					'button-default',
				destructive:
					'button-destructive',
				outline:
					'button-outline',
				secondary: 'button-secondary',
				ghost: 'button-ghost',
				highlight: 'button-highlight',
				buy: 'button-buy',
				link: 'button-link'
			},
			size: {
				default: 'button-default-2',
				sm: 'button-sm',
				lg: 'button-lg',
				icon: 'button-icon',
				xs: 'button-xs'
			}
		},
		defaultVariants: {
			variant: 'default',
			size: 'default'
		}
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
	export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			variant?: ButtonVariant;
			size?: ButtonSize;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = 'default',
		size = 'default',
		ref = $bindable(null),
		href = undefined,
		type = 'button',
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? 'link' : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}

<style>
	@layer ui {
		:global(.button-base) {
			display: inline-flex;
			flex-shrink: 0;
			cursor: pointer;
			align-items: center;
			justify-content: center;
			gap: 0.5rem;
			border-radius: 9999px;
			font-size: 0.875rem;
			line-height: 1.4286;
			font-weight: 700;
			white-space: nowrap;
			transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
			transition-duration: 150ms;
			outline-style: none;
		}

		:global(.button-base:focus-visible) {
			border-color: var(--ring);
			box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent);
		}

		:global(.button-base:disabled) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.button-base[aria-disabled="true"]) {
			pointer-events: none;
			opacity: 50%;
		}

		:global(.button-base[aria-invalid="true"]) {
			border-color: var(--destructive);
		}

		@media (pointer: coarse) {
			:global(.button-base) {
				-webkit-user-select: none;
				user-select: none;
			}
		}

		@media (pointer: coarse) {
			:global(.button-base:active) {
				scale: 0.97;
			}
		}

		:global(.button-base svg) {
			pointer-events: none;
			flex-shrink: 0;
		}

		:global(:where(.button-base svg)) {
			width: 1rem;
			height: 1rem;
		}

		:global(.button-default) {
			background-color: var(--primary);
			color: var(--primary-foreground);
		}

		@media (hover: hover) {
			:global(.button-default:hover) {
				background-color: color-mix(in oklab, var(--primary) 90%, transparent);
			}
		}

		:global(.button-destructive) {
			background-color: var(--destructive);
			color: #fff;
		}

		@media (hover: hover) {
			:global(.button-destructive:hover) {
				background-color: color-mix(in oklab, var(--destructive) 90%, transparent);
			}
		}

		:global(.button-destructive:is(.dark *)) {
			background-color: color-mix(in oklab, var(--destructive) 60%, transparent);
		}

		:global(.button-outline) {
			border-style: solid;
			border-width: 1px;
			background-color: var(--card);
		}

		@media (hover: hover) {
			:global(.button-outline:hover) {
				background-color: var(--accent);
				color: var(--accent-foreground);
			}
		}

		:global(.button-outline:is(.dark *)) {
			border-color: var(--input);
			background-color: color-mix(in oklab, var(--input) 30%, transparent);
		}

		@media (hover: hover) {
			:global(.button-outline:is(.dark *):hover) {
				background-color: color-mix(in oklab, var(--input) 50%, transparent);
			}
		}

		:global(.button-secondary) {
			background-color: var(--secondary);
			color: var(--secondary-foreground);
		}

		@media (hover: hover) {
			:global(.button-secondary:hover) {
				background-color: color-mix(in oklab, var(--secondary) 80%, transparent);
			}
		}

		@media (hover: hover) {
			:global(.button-ghost:hover) {
				background-color: var(--accent);
				color: var(--accent-foreground);
			}
		}

		@media (hover: hover) {
			:global(.button-ghost:is(.dark *):hover) {
				background-color: color-mix(in oklab, var(--accent) 50%, transparent);
			}
		}

		:global(.button-highlight) {
			background-color: var(--highlight);
			color: var(--highlight-foreground);
		}

		@media (hover: hover) {
			:global(.button-highlight:hover) {
				background-color: color-mix(in oklab, var(--highlight) 80%, transparent);
			}
		}

		:global(.button-buy) {
			background-color: var(--success);
			color: #fff;
		}

		@media (hover: hover) {
			:global(.button-buy:hover) {
				background-color: color-mix(in oklab, var(--success) 90%, transparent);
			}
		}

		:global(.button-buy:is(.dark *)) {
			color: var(--background);
		}

		:global(.button-link) {
			color: var(--primary);
			text-underline-offset: 4px;
		}

		@media (hover: hover) {
			:global(.button-link:hover) {
				text-decoration-line: underline;
			}
		}

		:global(.button-default-2) {
			height: 2.25rem;
			padding-inline: 1rem;
			padding-block: 0.5rem;
		}

		:global(.button-default-2:has(>svg)) {
			padding-inline: 0.75rem;
		}

		:global(.button-sm) {
			height: 2rem;
			gap: 0.375rem;
			border-radius: 9999px;
			padding-inline: 0.75rem;
		}

		:global(.button-sm:has(>svg)) {
			padding-inline: 0.625rem;
		}

		:global(.button-lg) {
			height: 2.5rem;
			border-radius: 9999px;
			padding-inline: 1.5rem;
		}

		:global(.button-lg:has(>svg)) {
			padding-inline: 1rem;
		}

		:global(.button-icon) {
			width: 2.25rem;
			height: 2.25rem;
		}

		:global(.button-xs) {
			height: 1.75rem;
			gap: 0.25rem;
			border-radius: 9999px;
			padding-inline: 0.625rem;
			font-size: 0.75rem;
			line-height: 1.3333;
		}

		:global(.button-xs:has(>svg)) {
			padding-inline: 0.5rem;
		}
	}
</style>
