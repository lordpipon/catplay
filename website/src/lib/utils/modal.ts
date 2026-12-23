import type { Attachment } from 'svelte/attachments';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), [tabindex="0"]';

/**
 * Makes a hand-built overlay behave as a dialog: focus moves in and stays in,
 * Escape closes it, and focus returns to where it was.
 */
export function modal(onClose?: () => void): Attachment<HTMLElement> {
	return (overlay) => {
		const previous = document.activeElement as HTMLElement | null;
		const items = () => [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
		overlay.setAttribute('role', 'dialog');
		overlay.setAttribute('aria-modal', 'true');
		overlay.tabIndex = -1;
		(items()[0] ?? overlay).focus();

		function handleKeydown(event: KeyboardEvent) {
			if (event.key === 'Escape' && onClose) {
				event.preventDefault();
				onClose();
			} else if (event.key === 'Tab') {
				const all = items();
				const last = all.length - 1;
				const at = all.indexOf(document.activeElement as HTMLElement);
				if (event.shiftKey ? at <= 0 : at === last) {
					event.preventDefault();
					(all[event.shiftKey ? last : 0] ?? overlay).focus();
				}
			}
		}
		// On window, so Escape still works after a focused button disappears.
		window.addEventListener('keydown', handleKeydown);
		return () => {
			window.removeEventListener('keydown', handleKeydown);
			previous?.focus();
		};
	};
}
