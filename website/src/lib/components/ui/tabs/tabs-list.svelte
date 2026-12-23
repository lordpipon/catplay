<script lang="ts" module>
	import { cn, variants, type VariantProps } from '$lib/utils.js';

	export const tabsListVariants = variants({
		base: "group/tabs-list tabs-list-base",
		variants: {
			variant: {
				default: "tabs-list-default",
				line: "tabs-list-line",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	});

	export type TabsListVariant = VariantProps<typeof tabsListVariants>["variant"];
</script>

<script lang="ts">
	import { Tabs as TabsPrimitive } from "bits-ui";
	

	let {
		ref = $bindable(null),
		variant = "default",
		class: className,
		...restProps
	}: TabsPrimitive.ListProps & {
		variant?: TabsListVariant;
	} = $props();
</script>

<TabsPrimitive.List
	bind:ref
	data-slot="tabs-list"
	data-variant={variant}
	class={cn(tabsListVariants({ variant }), className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.tabs-list-base) {
			display: inline-flex;
			width: fit-content;
			align-items: center;
			justify-content: center;
			border-radius: 9999px;
			padding: 0.25rem;
			color: var(--muted-foreground);
		}

		:global(.tabs-list-base:is(:where(.group\/tabs)[data-orientation="vertical"] *)) {
			height: fit-content;
			flex-direction: column;
		}

		:global(.tabs-list-base:is(:where(.group\/tabs):where([data-orientation="horizontal"]) *)) {
			height: 2.5rem;
		}

		:global(.tabs-list-base[data-variant="line"]) {
			border-radius: 0;
		}

		:global(.tabs-list-default) {
			background-color: var(--muted);
		}

		:global(.tabs-list-line) {
			gap: 0.25rem;
			background-color: transparent;
		}
	}
</style>
