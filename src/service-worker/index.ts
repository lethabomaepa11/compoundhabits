import { self } from '$app/service-worker';
import { version } from '$app/env';
import { immutable, assets } from '$app/manifest';

const PREFIX = 'compoundhabits-';
const CACHE = `${PREFIX}${version}`;
const OFFLINE = '/offline.html';
const paths = [
	...immutable,
	...assets.filter(
		({ path }) =>
			path === 'offline.html' ||
			path === 'icon.svg' ||
			path === 'manifest.webmanifest' ||
			path.startsWith('icons/')
	)
].map(({ path }) => new URL(path, self.location.origin).pathname);
const staticPaths = new Set(paths);

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(paths)));
});
self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (
					(key.startsWith(PREFIX) || key.startsWith('assets-') || key.startsWith('cache-')) &&
					key !== CACHE
				)
					await caches.delete(key);
			}
			await self.clients.claim();
		})()
	);
});
self.addEventListener('message', (event) => {
	if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});
self.addEventListener('push', (event) => {
	let tag = 'habit-reminder';
	try {
		const payload = event.data?.json();
		if (typeof payload?.tag === 'string') tag = payload.tag;
	} catch {
		/* Generic reminder if the payload is unavailable. */
	}
	event.waitUntil(
		self.registration.showNotification('A habit is due', {
			body: 'Open CompoundHabits to see your reminders.',
			icon: '/icons/icon-192.png',
			tag
		})
	);
});
self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	event.waitUntil(self.clients.openWindow('/#manual-tracking'));
});
self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (
		request.method !== 'GET' ||
		url.origin !== self.location.origin ||
		url.pathname.startsWith('/api/')
	)
		return;
	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request).catch(async () =>
				(await caches.open(CACHE))
					.match(OFFLINE)
					.then((response) => response || new Response('You are offline.', { status: 503 }))
			)
		);
	} else if (staticPaths.has(url.pathname)) {
		event.respondWith(
			(async () => (await (await caches.open(CACHE)).match(url.pathname)) || fetch(request))()
		);
	}
});
