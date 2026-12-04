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
	const habit = /^([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}):\d{4}-\d{2}-\d{2}$/i.exec(
		event.notification.tag
	);
	event.waitUntil(self.clients.openWindow(habit ? '/habit/' + habit[1] : '/capture?mode=manual'));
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
