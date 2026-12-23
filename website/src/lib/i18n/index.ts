import { defineCustomClientStrategy, getLocale, isLocale, type Locale } from '$lib/paraglide/runtime';
import { serverMessages } from './server-messages';

const STORAGE_KEY = 'language';

function savedLocale(): Locale | undefined {
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		return isLocale(saved) ? saved : undefined;
	} catch {
		// storage can be unavailable in private or embedded browsing contexts
		return undefined;
	}
}

// Paraglide's own localStorage strategy saves the detected language on the first
// visit, which would freeze "Automatic" to whatever the browser used that day.
// This one only stores a language the user picked in settings.
defineCustomClientStrategy('custom-setting', {
	getLocale: savedLocale,
	setLocale: () => {}
});

/** Each language in its own name, so people can find theirs in any interface language. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
	en: 'English',
	cs: 'Čeština',
	de: 'Deutsch',
	es: 'Español',
	fr: 'Français',
	hu: 'Magyar',
	id: 'Bahasa Indonesia',
	it: 'Italiano',
	ja: '日本語',
	ko: '한국어',
	nl: 'Nederlands',
	pl: 'Polski',
	pt: 'Português',
	ro: 'Română',
	ru: 'Русский',
	sv: 'Svenska',
	tr: 'Türkçe',
	uk: 'Українська',
	vi: 'Tiếng Việt',
	zh: '简体中文'
};

/** The language on screen: the saved choice, then the browser's list, then English. */
export function currentLocale(): Locale {
	return getLocale();
}

/** What the settings page shows: a saved language, or 'auto' to follow the browser. */
export function languageSetting(): Locale | 'auto' {
	return savedLocale() ?? 'auto';
}

export function saveLanguage(choice: string) {
	if (isLocale(choice)) localStorage.setItem(STORAGE_KEY, choice);
	else localStorage.removeItem(STORAGE_KEY);
	// Text is read once per component, so a fresh load is what applies it everywhere.
	window.location.reload();
}

// Placeholders that hold our own text rather than a player's name or question.
const TRANSLATED_PARTS = new Set(['reward', 'task', 'season']);

const exact = new Map<string, () => string>();
const patterns: { regex: RegExp; names: string[]; message: (inputs: any) => string }[] = [];

for (const [english, message] of serverMessages) {
	const names: string[] = [];
	const source = english
		.split(/(\{\w+\})/)
		.map((part) => {
			const name = part.match(/^\{(\w+)\}$/)?.[1];
			if (!name) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			names.push(name);
			return '([^]+?)';
		})
		.join('');
	if (names.length) patterns.push({ regex: new RegExp(`^${source}$`), names, message });
	else exact.set(english, message as () => string);
}

/**
 * Translates English text that reaches the page as data: API errors,
 * notifications, achievements. Text that isn't in server-messages.ts, such as
 * anything a player wrote, comes back untouched.
 */
export function translateText<T>(text: T): T | string {
	if (typeof text !== 'string' || currentLocale() === 'en') return text;
	const known = exact.get(text);
	if (known) return known();
	for (const { regex, names, message } of patterns) {
		const match = text.match(regex);
		if (match) {
			return message(
				Object.fromEntries(
					names.map((name, i) => [
						name,
						TRANSLATED_PARTS.has(name) ? translateText(match[i + 1]) : match[i + 1]
					])
				)
			);
		}
	}
	return text;
}

/**
 * Leaves the current language's texts where static/sw.js can read them, because
 * push notifications arrive in English and are shown while no page is open.
 */
export async function savePushTexts(): Promise<void> {
	if (!('caches' in window)) return;
	const texts =
		currentLocale() === 'en'
			? []
			: serverMessages.map(([english, message]) => {
					const names = [...english.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
					return [english, message(Object.fromEntries(names.map((name) => [name, `{${name}}`])))];
				});
	const cache = await caches.open('push-texts');
	await cache.put('/push-texts.json', new Response(JSON.stringify(texts)));
}

/** Country name in the current language, falling back to the English one. */
export function countryName(code: string, fallback: string): string {
	try {
		return new Intl.DisplayNames([currentLocale()], { type: 'region' }).of(code) ?? fallback;
	} catch {
		return fallback;
	}
}
