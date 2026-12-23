<script lang="ts">
	import { Avatar as AvatarPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: AvatarPrimitive.RootProps = $props();
</script>

<AvatarPrimitive.Root
	bind:ref
	data-slot="avatar"
	class={cn('avatar-3', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.avatar-3) {
			position: relative;
			display: flex;
			width: 2rem;
			height: 2rem;
			flex-shrink: 0;
			overflow: hidden;
			border-radius: 9999px;
		}
	}
</style>
