<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { keyboardMode, setKeyboardMode } from '$lib/stores/keyboard-mode';
	import Kbd from './Kbd.svelte';

	interface Hint {
		element: HTMLElement;
		code: string;
		x: number;
		y: number;
	}

	const CONTROLS = [
		'a[href]',
		'button',
		'input:not([type="hidden"])',
		'select',
		'textarea',
		'summary',
		'label',
		'[contenteditable="true"]',
		'[tabindex]:not([tabindex="-1"])',
		...['button', 'link', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option'].map(
			(role) => `[role="${role}"]`
		),
		...['switch', 'checkbox', 'radio', 'slider', 'combobox'].map((role) => `[role="${role}"]`)
	].join(',');

	// No code is the start of another, so a key press never has to wait to see
	// whether more letters follow: these keys stand alone, the rest start a pair.
	const SINGLE_KEYS = [...'1234567890asdfjkl'];
	const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];
	const ALL_CODES = [
		...SINGLE_KEYS,
		...LETTERS.filter((first) => !SINGLE_KEYS.includes(first)).flatMap((first) =>
			LETTERS.map((second) => first + second)
		)
	];

	let hints = $state<Hint[]>([]);
	let typed = $state('');
	let editing = $state(false);
	let announcement = $state('');

	// Controls keep their keys while they stay on screen.
	let codes = new Map<HTMLElement, string>();
	let held: { element: HTMLElement; code: string } | null = null;

	function isTextField(element: Element | null): boolean {
		if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true;
		if (element instanceof HTMLInputElement) {
			return !['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color'].includes(
				element.type
			);
		}
		return element instanceof HTMLElement && element.isContentEditable;
	}

	/** Where to draw the hint, or null when the control can't be reached right now. */
	function visiblePoint(element: HTMLElement): { x: number; y: number } | null {
		if (!element.checkVisibility({ visibilityProperty: true })) return null;
		if (element.closest('[inert]') || element.matches(':disabled, [aria-disabled="true"]')) {
			return null;
		}
		for (const rect of element.getClientRects()) {
			const left = Math.max(rect.left, 0);
			const top = Math.max(rect.top, 0);
			const right = Math.min(rect.right, window.innerWidth);
			const bottom = Math.min(rect.bottom, window.innerHeight);
			if (right - left < 4 || bottom - top < 4) continue;
			const probes = [
				[(left + right) / 2, (top + bottom) / 2],
				[left + 3, top + 3],
				[right - 3, bottom - 3]
			];
			for (const [x, y] of probes) {
				const hit = document.elementFromPoint(x, y);
				if (hit && (element.contains(hit) || hit.contains(element) && hit.closest('label'))) {
					return { x: left, y: top };
				}
			}
		}
		return null;
	}

	function isUsefulLabel(label: HTMLLabelElement): boolean {
		// Only labels that stand in for a hidden control, such as an upload area.
		const control = label.control;
		return !!control && !visiblePoint(control) && !(control as HTMLInputElement).disabled;
	}

	function scrollAreas(): HTMLElement[] {
		return [...document.querySelectorAll<HTMLElement>('div, ul, ol, section, aside, pre')].filter(
			(element) =>
				element.scrollHeight > element.clientHeight + 8 &&
				element.clientHeight > 40 &&
				/auto|scroll/.test(getComputedStyle(element).overflowY) &&
				// Arrow keys already move through these.
				!element.closest('[role="listbox"], [role="menu"]')
		);
	}

	function refresh() {
		const found = new Map<HTMLElement, { x: number; y: number }>();
		const add = (element: HTMLElement) => {
			if (found.has(element) || element.closest('[data-keyboard-mode]')) return;
			const point = visiblePoint(element);
			if (point) found.set(element, point);
		};
		for (const element of document.querySelectorAll<HTMLElement>(CONTROLS)) {
			if (element instanceof HTMLLabelElement && !isUsefulLabel(element)) continue;
			// A button inside a link (or the reverse) does one thing: one hint is enough.
			const outer = element.parentElement?.closest<HTMLElement>('a[href], button');
			if (outer && found.has(outer)) continue;
			add(element);
		}
		scrollAreas().forEach(add);

		codes = new Map([...codes].filter(([element]) => found.has(element)));
		const taken = new Set(codes.values());
		const free = ALL_CODES.filter((code) => !taken.has(code));
		// Page content gets the single keys before the menus around it.
		const isContent = (element: HTMLElement) =>
			element.closest('main, [role="dialog"], [role="alertdialog"], [role="listbox"], [role="menu"]')
				? 0
				: 1;
		const fresh = [...found.keys()].filter((element) => !codes.has(element));
		fresh.sort((a, b) => isContent(a) - isContent(b));
		for (const element of fresh) {
			const code = free.shift();
			if (code) codes.set(element, code);
		}

		hints = [...codes].map(([element, code]) => ({ element, code, ...found.get(element)! }));
		editing = isTextField(document.activeElement);
		if (typed && !hints.some((hint) => hint.code.startsWith(typed))) typed = '';
	}

	function press(element: HTMLElement, code: string) {
		if (element.dataset.keyHold !== undefined) {
			element.focus();
			held = { element, code: code.at(-1)! };
			element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
			return;
		}
		if (!element.matches(CONTROLS) && element.tabIndex < 0) element.tabIndex = -1;
		element.focus({ focusVisible: true } as FocusOptions);

		if (isTextField(element) || element.matches('[role="slider"], input[type="range"]')) return;
		if (!element.matches(CONTROLS)) return;
		// Focus alone opens a tooltip, and a click would close it again.
		if (element.dataset.slot === 'tooltip-trigger') return;
		// Menus and selects open on pointer or key events and ignore a bare click.
		if (element.matches('[aria-haspopup="menu"], [aria-haspopup="listbox"], [role="combobox"]')) {
			element.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
			);
			return;
		}
		if (element.matches('[role="option"]')) {
			const pointer = { bubbles: true, cancelable: true, pointerType: 'mouse' };
			element.dispatchEvent(new PointerEvent('pointermove', pointer));
			element.dispatchEvent(new PointerEvent('pointerdown', pointer));
			element.dispatchEvent(new PointerEvent('pointerup', pointer));
		}
		element.click();
	}

	/** The Latin letter or digit on the key, whatever layout is active. */
	function keyOf(event: KeyboardEvent): string | null {
		const key = event.key.toLowerCase();
		if (/^[a-z0-9]$/.test(key)) return key;
		if (event.key.length > 1) return null;
		return event.code.match(/^(?:Key|Digit)([A-Z0-9])$/)?.[1].toLowerCase() ?? null;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!event.isTrusted || event.isComposing) return;

		if (
			(event.ctrlKey || event.metaKey) &&
			!event.altKey &&
			(event.key === '/' || event.code === 'Slash')
		) {
			event.preventDefault();
			event.stopPropagation();
			if (!event.repeat) setKeyboardMode(!$keyboardMode);
			return;
		}
		if (!$keyboardMode || event.ctrlKey || event.metaKey || event.altKey) return;

		if (isTextField(document.activeElement)) {
			// Leave the field first; a second Escape closes the dialog around it.
			if (event.key === 'Escape') {
				event.preventDefault();
				event.stopPropagation();
				(document.activeElement as HTMLElement).blur();
				refresh();
			}
			return;
		}

		if (event.key === 'Escape' && typed) {
			event.preventDefault();
			event.stopPropagation();
			typed = '';
			return;
		}

		const key = keyOf(event);
		if (!key) return;
		event.preventDefault();
		event.stopPropagation();
		if (event.repeat) return;

		refresh();
		const next = typed + key;
		const match = hints.find((hint) => hint.code === next);
		if (match) {
			typed = '';
			press(match.element, match.code);
			requestAnimationFrame(refresh);
		} else {
			typed = hints.some((hint) => hint.code.startsWith(next)) ? next : '';
		}
	}

	function release() {
		held?.element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
		held = null;
	}

	function handleKeyup(event: KeyboardEvent) {
		if (event.isTrusted && held && keyOf(event) === held.code) release();
	}

	let wasOn = $keyboardMode;
	$effect(() => {
		const on = $keyboardMode;
		if (on !== wasOn) announcement = on ? m.keyboard_mode_on() : m.keyboard_mode_off();
		wasOn = on;
		if (!on) {
			hints = [];
			typed = '';
			release();
			return;
		}

		let frame = 0;
		const schedule = () => {
			frame ||= requestAnimationFrame(() => {
				frame = 0;
				refresh();
			});
		};
		schedule();
		window.addEventListener('scroll', schedule, { capture: true, passive: true });
		window.addEventListener('resize', schedule);
		window.addEventListener('focusin', schedule);
		// Catches everything else that moves or appears: data loading, menus, animations.
		const timer = setInterval(schedule, 300);
		return () => {
			cancelAnimationFrame(frame);
			clearInterval(timer);
			window.removeEventListener('scroll', schedule, { capture: true });
			window.removeEventListener('resize', schedule);
			window.removeEventListener('focusin', schedule);
		};
	});

	// Capture on window, so the keys are read before any page shortcut sees them.
	$effect(() => {
		window.addEventListener('keydown', handleKeydown, true);
		window.addEventListener('keyup', handleKeyup, true);
		window.addEventListener('blur', release);
		return () => {
			window.removeEventListener('keydown', handleKeydown, true);
			window.removeEventListener('keyup', handleKeyup, true);
			window.removeEventListener('blur', release);
		};
	});
</script>

<div class="announcer" role="status">{announcement}</div>

{#if $keyboardMode}
	<div class="layer" class:editing data-keyboard-mode aria-hidden="true">
		{#each hints as hint (hint.element)}
			{#if hint.code.startsWith(typed)}
				<span class="hint" style="left: {Math.max(hint.x - 14, 2)}px; top: {Math.max(hint.y - 8, 2)}px"
					><span class="done">{typed}</span>{hint.code.slice(typed.length)}</span
				>
			{/if}
		{/each}
		<div class="bar">
			<strong>{m.keyboard_mode()}</strong>
			{#if typed}<Kbd>{typed.toUpperCase()}</Kbd>{/if}
			<span><Kbd>Ctrl</Kbd> <Kbd>/</Kbd></span>
			<span><Kbd>Esc</Kbd></span>
		</div>
	</div>
{/if}

<style>
	.announcer {
		position: fixed;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}

	.layer {
		position: fixed;
		inset: 0;
		z-index: 2147483647;
		pointer-events: none;
	}

	.hint {
		position: absolute;
		padding: 0 0.3rem;
		border: 1px solid #1a1208;
		border-radius: 0.3rem;
		background: #ffd84d;
		color: #1a1208;
		font:
			700 0.75rem/1.15rem ui-monospace,
			monospace;
		text-transform: uppercase;
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.4);
	}

	.done {
		opacity: 0.45;
	}

	.editing .hint {
		opacity: 0.25;
	}

	.bar {
		position: absolute;
		bottom: calc(0.75rem + env(safe-area-inset-bottom));
		left: 50%;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.4rem 0.9rem;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--popover);
		color: var(--popover-foreground);
		font-size: 0.8125rem;
		transform: translateX(-50%);
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.25);
	}

	@media (width < 48rem) {
		.bar {
			bottom: calc(4.5rem + env(safe-area-inset-bottom));
		}
	}
</style>
