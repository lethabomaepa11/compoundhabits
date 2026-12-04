import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

// Exercise the built worker in a simulated worker environment, without a browser.
const manifest = JSON.parse(readFileSync('static/manifest.webmanifest', 'utf8'));
assert.equal(manifest.display, 'standalone');
for (const icon of manifest.icons) {
	const png = readFileSync(`static${icon.src}`);
	const [width, height] = icon.sizes.split('x').map(Number);
	assert.equal(png.readUInt32BE(16), width);
	assert.equal(png.readUInt32BE(20), height);
}
const listeners = new Map();
const stored = new Map();
const removed = [];
let precached = [];
let claimed = false;
let openedPath;
let skipWaiting = false;
const cache = {
	async addAll(paths) {
		precached = paths;
		for (const path of paths)
			stored.set(
				path,
				new Response(path === '/offline.html' ? 'Offline fallback' : 'Static asset')
			);
	},
	async match(path) {
		return stored.get(path)?.clone();
	}
};
const worker = {
	location: { origin: 'https://compoundhabits.test' },
	addEventListener(name, handler) {
		listeners.set(name, handler);
	},
	clients: {
		async openWindow(path) {
			openedPath = path;
		},
		async claim() {
			claimed = true;
		}
	},
	async skipWaiting() {
		skipWaiting = true;
	}
};
runInNewContext(readFileSync('.svelte-kit/output/client/service-worker.js', 'utf8'), {
	self: worker,
	location: { pathname: '/service-worker.js' },
	URL,
	Response,
	fetch: async () => {
		throw new Error('offline');
	},
	caches: {
		async open() {
			return cache;
		},
		async keys() {
			return ['compoundhabits-old', 'assets-old', 'unrelated-app-cache'];
		},
		async delete(key) {
			removed.push(key);
			return true;
		}
	}
});
async function lifecycle(name) {
	let work;
	listeners.get(name)({
		waitUntil(value) {
			work = value;
		}
	});
	await work;
}
await lifecycle('install');
assert.ok(precached.includes('/offline.html'));
assert.ok(precached.some((path) => path.endsWith('.woff2')));
assert.ok(
	!precached.some(
		(path) =>
			path.startsWith('/api/') || path.startsWith('/habit/') || path.startsWith('/fonts/inter/')
	)
);
await lifecycle('activate');
assert.equal(claimed, true);
assert.deepEqual(removed, ['compoundhabits-old', 'assets-old']);
async function fetchEvent(path, method = 'GET', mode = 'cors') {
	let result;
	listeners.get('fetch')({
		request: { url: `https://compoundhabits.test${path}`, method, mode },
		respondWith(value) {
			result = value;
		}
	});
	return result ? await result : undefined;
}
const fallback = await fetchEvent('/habit/private-record', 'GET', 'navigate');
assert.equal(await fallback.text(), 'Offline fallback');
assert.equal(stored.has('/habit/private-record'), false);
assert.equal(await fetchEvent('/api/auth/get-session'), undefined);
assert.equal(await fetchEvent('/api/activity', 'POST'), undefined);
assert.equal(await fetchEvent('/__data.json'), undefined);
assert.equal(await (await fetchEvent('/icons/icon-192.png')).text(), 'Static asset');
const reminderHabit = 'cfee19d8-7136-4f10-a77c-742434d14328';
for (const [tag, expected] of [
	[reminderHabit + ':2026-12-04', '/habit/' + reminderHabit],
	['habit-reminder', '/capture?mode=manual']
]) {
	let navigation;
	listeners.get('notificationclick')({
		notification: { tag, close() {} },
		waitUntil(promise) {
			navigation = promise;
		}
	});
	await navigation;
	assert.equal(openedPath, expected);
}
listeners.get('message')({ data: { type: 'SKIP_WAITING' } });
assert.equal(skipWaiting, true);
console.log(
	'PWA checks passed: manifest, icon sizes, offline navigation, asset cache, private API exclusion and update activation.'
);
