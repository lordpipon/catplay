import type { Plugin } from 'vite';

const NAMES = /^export const (\w+) = /gm;
// A text without plurals: one function returning one template literal.
const PLAIN =
	/^export const (\w+) = \/\*\* .*? \*\/ \(i?\) => \{\n\treturn \/\*\* @type \{LocalizedString\} \*\/ \(`((?:[^`\\]|\\.)*)`\)\n\};\n/gm;
const ALIASES = /^export \{ (\w+) as "(\w+)" \}/gm;

/** One language: plain texts become a single JSON string, the rest stay functions. */
export function compactLocale(code: string): string {
	const texts: Record<string, string> = {};
	const source = code
		.replace(/^\/\*\* @typedef .*\n/gm, '')
		.replace(/^export \{ .* \}.*\n?/gm, '')
		.replace(/^const (_\w+) = /gm, 'export const $1 = ')
		.replace(PLAIN, (whole, key: string, body: string) => {
			const text = body.replace(/\$\{i\?\.(\w+)\}/g, '\u0001$1\u0002');
			if (/(^|[^\\])\$\{/.test(text)) return whole;
			texts[key] = text.replace(/\\([^])/g, (escape, char: string) =>
				'`\\$'.includes(char) ? char : JSON.parse(`"${escape}"`)
			);
			return '';
		});
	const functions = [...source.matchAll(NAMES)].map((match) => match[1]);
	const json = JSON.stringify(JSON.stringify(texts));
	return `${source}\nexport default { ...JSON.parse(${json}), ${functions.join(', ')} };`;
}

/** The entry every page imports: looks the text up instead of a 20-way `if` each. */
export function compactIndex(code: string): string {
	const locales = [...code.matchAll(/^import \* as (__\w+) from "\.\/([\w-]+)\.js"/gm)];
	const keys = [...code.matchAll(NAMES)].map((match) => match[1]);
	if (!locales.length || !keys.length) {
		throw new Error('Paraglide output changed: update compact-messages.ts');
	}
	const aliases = [...code.matchAll(ALIASES)];
	return [
		'import { getLocale } from "../runtime.js";',
		...locales.map(([, name, locale]) => `import ${name} from "./${locale}.js";`),
		`const __byLocale = { ${locales.map(([, name, locale]) => `"${locale}": ${name}`).join(', ')} };`,
		'const __message = (key) => (inputs = {}, options = {}) => {',
		'	const text = __byLocale[options.locale ?? getLocale()][key];',
		"	if (typeof text === 'function') return text(inputs);",
		'	return text.replace(/\\u0001(\\w+)\\u0002/g, (_, name) => inputs[name]);',
		'};',
		...keys.map((key) => `export const ${key} = /* @__PURE__ */ __message('${key}');`),
		...aliases.map(
			([, name, alias]) =>
				`const ${name} = /* @__PURE__ */ __message('${name}');\nexport { ${name} as "${alias}" };`
		)
	].join('\n');
}

/**
 * Paraglide writes a function per text and language, some 38,000 of them, and
 * bundling those needs more memory than the limit set in the Dockerfile. Builds
 * therefore ship the texts as data. The server bundle keeps English only: pages
 * render in the browser (`ssr = false`), so it never shows a translation.
 */
export function compactMessages(): Plugin {
	return {
		name: 'compact-messages',
		apply: 'build',
		enforce: 'pre',
		transform(code, id, options) {
			const file = id.match(/\/paraglide\/messages\/([\w-]+)\.js$/)?.[1];
			if (!file) return;
			if (file === '_index') return { code: compactIndex(code), map: null };
			if (options?.ssr && file !== 'en') {
				return { code: "export { default } from './en.js';", map: null };
			}
			return { code: compactLocale(code), map: null };
		}
	};
}
