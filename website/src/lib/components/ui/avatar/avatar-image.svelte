<script lang="ts">
	import { Avatar as AvatarPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: AvatarPrimitive.ImageProps = $props();
</script>

<AvatarPrimitive.Image
	bind:ref
	data-slot="avatar-image"
	class={cn('avatar-image', className)}
	{...restProps}
/>

<style>
	@layer ui {
		:global(.avatar-image) {
			aspect-ratio: 1 / 1;
			width: 100%;
			height: 100%;
		}
	}
</style>
