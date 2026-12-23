// [English, translated] pairs saved by savePushTexts() in src/lib/i18n/index.ts.
async function loadTexts() {
	try {
		const cache = await caches.open('push-texts');
		const saved = await cache.match('/push-texts.json');
		return saved ? await saved.json() : [];
	} catch {
		return [];
	}
}

// Same rules as translateText() in src/lib/i18n/index.ts; keep the two in step.
const TRANSLATED_PARTS = ['reward', 'task', 'season'];

function translate(text, texts) {
	const known = texts.find(([english]) => english === text);
	if (known) return known[1];
	for (const [english, translated] of texts) {
		const names = [];
		const source = english
			.split(/(\{\w+\})/)
			.map((part) => {
				const name = /^\{(\w+)\}$/.exec(part);
				if (!name) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
				names.push(name[1]);
				return '([^]+?)';
			})
			.join('');
		if (!names.length) continue;
		const match = new RegExp(`^${source}$`).exec(text);
		if (!match) continue;
		return translated.replace(/\{(\w+)\}/g, (whole, name) => {
			const index = names.indexOf(name);
			if (index < 0) return whole;
			const value = match[index + 1];
			return TRANSLATED_PARTS.includes(name) ? translate(value, texts) : value;
		});
	}
	return text;
}

async function show(data) {
	const texts = await loadTexts();
	// The body of these is what another player wrote.
	const fromPlayer = data.type === 'DM' || data.type === 'MENTION';
	const message = data.message || '';
	await self.registration.showNotification(translate(data.title || 'Catplay', texts), {
		body: fromPlayer ? message : translate(message, texts),
		icon: '/catplay.png',
		badge: '/favicon-48x48.png',
		data: { url: data.url || '/' },
		tag: data.tag || 'catplay-notification'
	});
}

self.addEventListener('push', (event) => {
	let data = {};
	try {
		data = event.data ? event.data.json() : {};
	} catch {
		data = { title: 'Catplay', message: 'New notification' };
	}

	event.waitUntil(show(data));
});

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const url = event.notification.data && event.notification.data.url ? event.notification.data.url : '/';
	event.waitUntil(
		clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
			for (const client of clientList) {
				if ('focus' in client) {
					return client.navigate(url).then(() => client.focus()).catch(() => client.focus());
				}
			}
			return clients.openWindow(url);
		})
	);
});

function urlBase64ToUint8Array(base64String) {
	const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
	const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
	const rawData = atob(base64);
	const outputArray = new Uint8Array(rawData.length);
	for (let i = 0; i < rawData.length; ++i) {
		outputArray[i] = rawData.charCodeAt(i);
	}
	return outputArray;
}

// The push service can rotate a subscription at any time; without this handler
// notifications would silently stop until the user re-enables the toggle.
self.addEventListener('pushsubscriptionchange', (event) => {
	event.waitUntil(
		(async () => {
			const keyRes = await fetch('/api/push/vapid-key');
			const { publicKey } = await keyRes.json();
			if (!publicKey) return;
			const subscription = await self.registration.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: urlBase64ToUint8Array(publicKey)
			});
			await fetch('/api/push/subscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(subscription.toJSON())
			});
		})()
	);
});
