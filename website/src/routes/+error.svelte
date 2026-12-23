<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import { CONTACT_EMAIL, DISCORD_INVITE } from '$lib/site';

	let clickCount = $state(0);

	const status = page.status;
	const message = getDefaultMessage(status);

	function getDefaultMessage(status: number) {
		switch (status) {
			case 404:
				return m.this_page_doesnt_exist_you_might();
			case 403:
				return m.you_dont_have_permission_to_access();
			case 429:
				return m.too_many_requests_youre_hitting_our();
			case 500:
				return m.our_magic_machine_just_imploded_dont();
			default:
				return m.something_went_wrong_we_have_no();
		}
	}

	function handleImageClick() {
		clickCount++;
	}

	function handleMouseLeave() {
		clickCount = 0;
	}

	let tooltipMessage = $derived(
		clickCount >= 15 ? 'ok you win' : clickCount >= 3 ? 'stop clicking' : 'ts pmo too icl'
	);
</script>

<svelte:head>
	<title>{status} | Catplay</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="center-3">
	<div class="column-3">
		<h1 class="title-3" style="font-size: 3rem; line-height: 1;">
			{m.status_wrong_turn({ status })}
		</h1>
		<p class="note-8">
			{message}
		</p>
		<div class="column-4">
			<Button variant="link" href={DISCORD_INVITE} target="_blank">@Discord</Button>
			<Button variant="link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</Button>
		</div>
	</div>

	<div
		class="group part-9"
		role="button"
		tabindex="0"
		onclick={handleImageClick}
		onmouseleave={handleMouseLeave}
		onkeydown={(e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				handleImageClick();
			}
		}}
		aria-label={m.click_to_interact_with_error_illustration()}
	>
		<img
			src="/404.gif"
			alt={m.n_404_error_illustration()}
			class="image"
		/>
		<div
			class="error-overlay"
		>
			{tooltipMessage}
			<div
				class="overlay"
			></div>
		</div>
	</div>
</div>

<style>
	.center-3 {
		display: flex;
		min-height: 70vh;
		align-items: center;
		justify-content: center;
		gap: 3rem;
	}

	.column-3 {
		display: flex;
		max-width: 32rem;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
	}

	.title-3 {
		margin-bottom: 1rem;
		color: var(--primary);
	}

	.note-8 {
		margin-bottom: 2rem;
		font-size: 1.125rem;
		line-height: 1.5556;
		color: var(--muted-foreground);
	}

	.column-4 {
		display: flex;
		flex-direction: column;
	}

	.part-9 {
		position: relative;
		display: none;
	}

	@media (width >= 64rem) {
		.part-9 {
			display: block;
		}
	}

	.image {
		height: 16rem;
		width: 16rem;
		cursor: pointer;
		object-fit: contain;
		transition-property: transform, translate, scale, rotate;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 300ms;
	}

	@media (hover: hover) {
		.image:hover {
			scale: 110% 110%;
			rotate: 12deg;
		}
	}

	:global(.error-overlay) {
		position: absolute;
		top: -3rem;
		left: 50%;
		z-index: 10;
		translate: -50% 0;
		border-radius: var(--radius);
		background-color: #000;
		padding-inline: 0.75rem;
		padding-block: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		white-space: nowrap;
		color: #fff;
		opacity: 0%;
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 200ms;
	}

	@media (hover: hover) {
		:global(.error-overlay:is(:where(.group):hover *)) {
			opacity: 100%;
		}
	}

	.overlay {
		position: absolute;
		top: 100%;
		left: 50%;
		height: 0;
		width: 0;
		translate: -50% 0;
		border-top-style: solid;
		border-top-width: 4px;
		border-right-style: solid;
		border-right-width: 4px;
		border-left-style: solid;
		border-left-width: 4px;
		border-color: transparent;
		border-top-color: #000;
	}
</style>
