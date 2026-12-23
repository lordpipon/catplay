<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	type Props = {
		value?: string;
		oncomplete?: () => void;
		disabled?: boolean;
		error?: boolean;
		autocomplete?: 'one-time-code' | 'off';
		ariaLabel?: string;
	};

	let {
		value = $bindable(''),
		oncomplete,
		disabled = false,
		error = false,
		autocomplete = 'one-time-code',
		ariaLabel = '6-digit code'
	}: Props = $props();

	const LENGTH = 6;
	let boxes = $state<Array<HTMLInputElement | null>>(Array(LENGTH).fill(null));
	let focusedIndex = $state<number | null>(null);

	let digits = $derived(
		Array.from({ length: LENGTH }, (_, index) => value.replace(/\D/g, '')[index] ?? '')
	);
	let complete = $derived(digits.every((digit) => digit.length === 1));

	function focusBox(index: number) {
		boxes[index]?.focus();
	}

	function commit(next: string[], focusIndex?: number) {
		const nextValue = next.join('');
		value = nextValue;
		if (focusIndex !== undefined) focusBox(focusIndex);
	}

	function distribute(raw: string, startIndex: number) {
		const numbers = raw.replace(/\D/g, '').slice(0, LENGTH - startIndex);
		if (!numbers) return;
		const next = [...digits];
		for (let offset = 0; offset < numbers.length; offset++) {
			next[startIndex + offset] = numbers[offset];
		}
		commit(next, Math.min(startIndex + numbers.length, LENGTH - 1));
	}

	function handleInput(index: number, raw: string) {
		const numbers = raw.replace(/\D/g, '');
		if (!numbers) {
			const next = [...digits];
			next[index] = '';
			commit(next);
			return;
		}
		if (numbers.length > 1) {
			distribute(numbers, index);
			return;
		}
		const next = [...digits];
		next[index] = numbers;
		commit(next, Math.min(index + 1, LENGTH - 1));
	}

	function handleKeydown(index: number, event: KeyboardEvent) {
		if (event.key === 'Backspace') {
			event.preventDefault();
			const next = [...digits];
			if (next[index]) {
				next[index] = '';
			} else if (index > 0) {
				next[index - 1] = '';
				commit(next, index - 1);
				return;
			}
			commit(next);
			return;
		}
		if (event.key === 'Delete') {
			event.preventDefault();
			const next = [...digits];
			next[index] = '';
			commit(next);
			return;
		}
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			focusBox(Math.max(0, index - 1));
			return;
		}
		if (event.key === 'ArrowRight') {
			event.preventDefault();
			focusBox(Math.min(LENGTH - 1, index + 1));
			return;
		}
		if (event.key === 'Enter') {
			event.preventDefault();
			if (complete && !event.repeat && !event.isComposing) oncomplete?.();
		}
	}

	function handlePaste(index: number, event: ClipboardEvent) {
		const text = event.clipboardData?.getData('text') ?? '';
		if (!/\d/.test(text)) return;
		event.preventDefault();
		distribute(text, index);
	}
</script>

<div class="inline-box-9" role="group" aria-label={ariaLabel}>
	{#each digits as digit, index (index)}
		<input
			bind:this={boxes[index]}
			class="code-box verification-code-input-field {digit && !error
				? 'verification-code-input-highlighted'
				: ''} {error ? 'verification-code-input-highlighted-2' : ''}"
			class:pop={Boolean(digit) && focusedIndex === index}
			class:complete={complete && !error}
			class:shake={error}
			value={digit}
			type="text"
			inputmode="numeric"
			pattern="[0-9]*"
			autocapitalize="none"
			spellcheck="false"
			maxlength={LENGTH}
			autocomplete={index === 0 ? autocomplete : 'off'}
			aria-label={m.arialabel_digit_index({ ariaLabel, index: index + 1 })}
			aria-invalid={error}
			{disabled}
			onfocus={() => (focusedIndex = index)}
			onblur={() => (focusedIndex = null)}
			oninput={(event) => handleInput(index, event.currentTarget.value)}
			onkeydown={(event) => handleKeydown(index, event)}
			onpaste={(event) => handlePaste(index, event)}
		/>
	{/each}
</div>

<style>
	.inline-box-9 {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.375rem;
		padding-block: 0.25rem;
	}

	@media (width >= 40rem) {
		.inline-box-9 {
			gap: 0.5rem;
		}
	}

	:global(.verification-code-input-field) {
		height: 3.5rem;
		width: 3rem;
		border-radius: var(--radius-xl);
		border-style: solid;
		border-width: 2px;
		border-color: var(--border);
		background-color: color-mix(in oklab, var(--background) 80%, transparent);
		text-align: center;
		font-size: 1.5rem;
		line-height: 1.3333;
		font-weight: 700;
		color: var(--foreground);
		box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	:global(.verification-code-input-field:focus) {
		border-color: var(--primary);
		box-shadow: 0 0 0 4px color-mix(in oklab, var(--primary) 20%, transparent), 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
		outline-style: none;
	}

	@media (width >= 40rem) {
		:global(.verification-code-input-field) {
			height: 4rem;
			width: 3.5rem;
			font-size: 1.875rem;
			line-height: 1.2;
		}
	}

	:global(.verification-code-input-highlighted) {
		border-color: var(--primary);
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
	}

	:global(.verification-code-input-highlighted-2) {
		border-color: var(--destructive);
	}

	.pop {
		animation: code-pop 180ms ease-out;
	}

	.complete {
		animation: code-complete 420ms ease-out;
	}

	.shake {
		animation: code-shake 320ms ease-in-out;
	}

	@keyframes code-pop {
		0% {
			transform: scale(0.92);
		}
		60% {
			transform: scale(1.06);
		}
		100% {
			transform: scale(1);
		}
	}

	@keyframes code-complete {
		0%,
		100% {
			transform: translateY(0);
		}
		45% {
			transform: translateY(-3px);
		}
	}

	@keyframes code-shake {
		0%,
		100% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-4px);
		}
		75% {
			transform: translateX(4px);
		}
	}
</style>
