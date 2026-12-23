import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { isoImport } from 'vite-plugin-iso-import';
import { compactMessages } from './compact-messages';

export default defineConfig(({ command }) => ({
	plugins: [
		// `npm run build` compiles the messages beforehand. Doing it inside the
		// build keeps hundreds of MB alive until the end, over the Dockerfile's limit.
		command === 'serve' &&
			paraglideVitePlugin({
				project: './project.inlang',
				outdir: './src/lib/paraglide',
				outputStructure: 'locale-modules',
				strategy: ['custom-setting', 'preferredLanguage', 'baseLocale']
			}),
		compactMessages(),
		sveltekit(),
		isoImport()
	],
	server: {
		allowedHosts: true
	}
}));
