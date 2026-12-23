import { writable } from 'svelte/store';

const STORAGE_KEY = 'keyboard-mode';

function load(): boolean {
	try {
		return localStorage.getItem(STORAGE_KEY) === 'on';
	} catch {
		// storage can be unavailable on the server and in private browsing
		return false;
	}
}

/** While on, every control on screen shows the keys that press it. */
export const keyboardMode = writable(load());

export function setKeyboardMode(on: boolean) {
	keyboardMode.set(on);
	try {
		localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
	} catch {
		// the mode still works until the page is closed
	}
}
