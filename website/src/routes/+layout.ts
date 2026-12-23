import { currentLocale } from '$lib/i18n';
export const ssr = false;

/** @type {import('@sveltejs/kit').Load} */
export const load = async ({ data }) => {
	document.documentElement.lang = currentLocale();
	return data;
};
