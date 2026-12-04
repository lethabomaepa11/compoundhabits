import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { Server } from '../.svelte-kit/output/server/index.js';
import { manifest } from '../.svelte-kit/output/server/manifest.js';

// Backend integration only: requests are dispatched in memory, never to a browser or local server.
const env = parseEnv(readFileSync('.env', 'utf8'));
const server = new Server(manifest);
await server.init({ env, read: (file) => readFileSync(`.svelte-kit/output/client/${file}`) });
for (const path of ['/', '/login', '/signup', '/api/health']) {
	const response = await server.respond(new Request(new URL(path, env.BETTER_AUTH_URL)), {
		getClientAddress: () => '127.0.0.1'
	});
	console.log(`${path}: ${response.status}`);
	assert.equal(response.status, 200);
	const body = await response.text();
	if (path === '/') {
		assert.ok(body.includes('Small steps.'));
		assert.ok(body.includes('manifest.webmanifest'));
		assert.ok(body.includes('service-worker.js'));
	}
}
console.log('Production server-rendering and live database health checks passed.');

assert.equal(
	new URL(env.DATABASE_URL).pathname,
	'/compoundhabits',
	'Use a CompoundHabits database for SSR fixtures'
);
const email = `ssr-${randomUUID()}@example.com`;
let userId;
const pool = new pg.Pool({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 15000 });
try {
	const signup = await server.respond(
		new Request(new URL('/api/auth/sign-up/email', env.BETTER_AUTH_URL), {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', origin: env.BETTER_AUTH_URL },
			body: JSON.stringify({ email, password: `Test-${randomUUID()}`, name: 'SSR Test' })
		}),
		{ getClientAddress: () => '127.0.0.1' }
	);
	assert.ok([200, 201].includes(signup.status), 'Account creation through the production router');
	const account = await signup.json();
	userId = account.user.id;
	const cookie = signup.headers
		.getSetCookie()
		.map((value) => value.split(';')[0])
		.join('; ');
	const habitId = randomUUID();
	const systemId = randomUUID();
	await pool.query('INSERT INTO habit_systems(id,user_id,name) VALUES ($1,$2,$3)', [
		systemId,
		userId,
		'Learning every day'
	]);
	const entryId = randomUUID();
	await pool.query('INSERT INTO habits(id,user_id,name,system_id) VALUES ($1,$2,$3,$4)', [
		habitId,
		userId,
		'A little reading',
		systemId
	]);
	await pool.query('INSERT INTO entries(id,user_id,text,proposal) VALUES ($1,$2,$3,$4)', [
		entryId,
		userId,
		'Read for twenty minutes.',
		'{}'
	]);
	await pool.query(
		'INSERT INTO activities(user_id,habit_id,entry_id,text,occurred_on,quantity,unit) VALUES ($1,$2,$3,$4,current_date,20,$5)',
		[userId, habitId, entryId, 'Read for twenty minutes.', 'minutes']
	);
	for (const path of [
		'/',
		`/habit/${habitId}`,
		'/habits',
		'/capture',
		'/capture?mode=manual',
		'/review',
		'/journal',
		`/systems/${systemId}`
	]) {
		const response = await server.respond(
			new Request(new URL(path, env.BETTER_AUTH_URL), { headers: { cookie } }),
			{ getClientAddress: () => '127.0.0.1' }
		);
		assert.equal(response.status, 200);
		const html = await response.text();
		if (path === '/' || path.startsWith('/habit/') || path === '/journal')
			assert.ok(html.includes('Read for twenty minutes.'));
		if (path === '/habits' || path === '/journal' || path.startsWith('/systems/'))
			assert.ok(html.includes('aria-current="page"'));
		if (path === '/') {
			assert.ok(html.includes('Reflect on your progress'));
			assert.doesNotMatch(html, /id="manual-tracking"|class="capture-input"/);
		}
		if (path === '/capture') {
			assert.ok(html.includes('class="capture-input"'));
			assert.doesNotMatch(html, /id="manual-tracking"|Create system manually/);
		}
		if (path.includes('mode=manual')) assert.ok(html.includes('id="manual-tracking"'));
		if (path === '/review') assert.ok(html.includes('Save reflection'));
		if (path === '/habits') assert.ok(html.includes('Create system manually'));
		assert.equal(response.headers.get('cache-control'), 'private, no-store');
	}
	console.log(
		'Authenticated overview, habits, journal, habit detail and system navigation rendered with real data.'
	);
} finally {
	if (userId) await pool.query('DELETE FROM "user" WHERE id=$1 AND email=$2', [userId, email]);
	await pool.end();
}
// The embedded production server owns a long-lived pool; all checks and fixture cleanup are complete.
process.exit(0);
