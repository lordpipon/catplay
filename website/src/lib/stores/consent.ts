import { browser } from '$app/environment';
import { get, writable } from 'svelte/store';

const KEY = 'cookie-consent';
const VERSION = 1;
// Ask again after six months
const MAX_AGE = 1000 * 60 * 60 * 24 * 182;

export type Consent = { ads: boolean; at: number; version: number };

function read(): Consent | null {
	if (!browser) return null;
	try {
		const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Consent | null;
		if (saved?.version !== VERSION || Date.now() - saved.at > MAX_AGE) return null;
		return saved;
	} catch {
		return null;
	}
}

export const consent = writable<Consent | null>(read());
export const consentDialogOpen = writable(false);

export function saveConsent(ads: boolean) {
	const withdrawn = get(consent)?.ads === true && !ads;
	const next = { ads, at: Date.now(), version: VERSION };
	try {
		localStorage.setItem(KEY, JSON.stringify(next));
	} catch {
		// storage can be unavailable in private browsing; the choice then lasts until reload
	}
	consent.set(next);
	consentDialogOpen.set(false);
	// A script that already ran cannot be unloaded, so start from a clean page
	if (withdrawn && document.querySelector('script[src*="googlesyndication"]')) location.reload();
}
