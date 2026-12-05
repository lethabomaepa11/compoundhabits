import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { Server } from '../.svelte-kit/output/server/index.js';
import { manifest } from '../.svelte-kit/output/server/manifest.js';

// Backend integration only: requests are dispatched in memory, never to a browser or local server.
const env = parseEnv(readFileSync(process.argv[2] ?? '.env', 'utf8'));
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

assert.ok(
	['/compoundhabits', '/compoundhabits_qa'].includes(new URL(env.DATABASE_URL).pathname),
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
		'/systems',
		'/planner',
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
			assert.ok(html.includes('id="quick-entry-heading"'));
			assert.ok(html.includes('class="capture-input"'));
			assert.doesNotMatch(html, /id="manual-tracking"/);
		}
		if (path === '/capture') {
			assert.ok(html.includes('class="capture-input"'));
			assert.doesNotMatch(html, /id="manual-tracking"|Create system manually/);
		}
		if (path.includes('mode=manual')) assert.ok(html.includes('id="manual-tracking"'));
		if (path === '/review') assert.ok(html.includes('Save reflection'));
		if (path === '/systems') assert.ok(html.includes('Organize manually'));
		if (path === '/planner') assert.ok(html.includes('Add task'));
		assert.equal(response.headers.get('cache-control'), 'private, no-store');
	}
	async function postForm(path, fields) {
		const url = new URL(path, env.BETTER_AUTH_URL);
		return server.respond(
			new Request(url, {
				method: 'POST',
				headers: { cookie, origin: url.origin, accept: 'text/html' },
				body: new URLSearchParams(fields)
			}),
			{ getClientAddress: () => '127.0.0.1' }
		);
	}
	const created = await postForm('/systems?/create', {
		system: JSON.stringify({
			name: 'Morning routine',
			description: '',
			existing: [],
			newHabits: []
		})
	});
	assert.equal(created.status, 303);
	const createdSystem = created.headers.get('location');
	assert.match(createdSystem, /^\/systems\/[0-9a-f-]+$/);
	assert.equal(
		(
			await postForm(createdSystem + '?/details', {
				name: 'Morning practice',
				description: 'Before work'
			})
		).status,
		303
	);
	assert.equal(
		(
			await postForm('/habit/' + habitId + '?/details', {
				name: 'Read a page',
				description: 'After breakfast'
			})
		).status,
		303
	);
	assert.equal(
		(await pool.query('SELECT name FROM habits WHERE id=$1 AND user_id=$2', [habitId, userId]))
			.rows[0].name,
		'Read a page'
	);
	assert.equal(
		(
			await postForm('/systems?/create', {
				system: JSON.stringify({
					name: 'Morning practice',
					description: '',
					existing: [],
					newHabits: []
				})
			})
		).status,
		409
	);
	const secondHabit = randomUUID();
	await pool.query('INSERT INTO habits(id,user_id,name) VALUES ($1,$2,$3)', [
		secondHabit,
		userId,
		'Stretch'
	]);
	const newSystem = createdSystem.split('/').pop();
	async function move(destination, selections) {
		const url = new URL('/api/system-membership', env.BETTER_AUTH_URL);
		const response = await server.respond(
			new Request(url, {
				method: 'POST',
				headers: { cookie, origin: url.origin, 'content-type': 'application/json' },
				body: JSON.stringify({ destination, habits: selections })
			}),
			{ getClientAddress: () => '127.0.0.1' }
		);
		return response.status;
	}
	assert.equal(
		await move(newSystem, [
			{ id: habitId, current: systemId },
			{ id: secondHabit, current: systemId }
		]),
		409
	);
	assert.equal(
		(await pool.query('SELECT system_id FROM habits WHERE id=$1', [habitId])).rows[0].system_id,
		systemId
	);
	assert.equal(
		await move(newSystem, [
			{ id: habitId, current: systemId },
			{ id: secondHabit, current: null }
		]),
		200
	);
	assert.equal(
		await move(null, [
			{ id: habitId, current: newSystem },
			{ id: secondHabit, current: newSystem }
		]),
		200
	);
	assert.equal(await move(systemId, [{ id: habitId, current: null }]), 200);
	assert.equal(
		(await pool.query('SELECT habit_id FROM activities WHERE entry_id=$1', [entryId])).rows[0]
			.habit_id,
		habitId
	);
	await pool.query(`UPDATE "user" SET "createdAt"=now()-interval '8 days' WHERE id=$1`, [userId]);
	async function captureHtml() {
		const response = await server.respond(
			new Request(new URL('/capture', env.BETTER_AUTH_URL), { headers: { cookie } }),
			{ getClientAddress: () => '127.0.0.1' }
		);
		assert.equal(response.status, 200);
		return response.text();
	}
	assert.ok((await captureHtml()).includes('class="capture-input"'));
	await pool.query(
		"INSERT INTO activities(user_id,habit_id,source,text,occurred_on) VALUES ($1,$2,'manual','Past year',date_trunc('year',current_date)-interval '1 year')",
		[userId, habitId]
	);
	for (const frequency of ['week', 'month', 'year']) {
		if (frequency === 'year') {
			await pool.query(
				"INSERT INTO billing_payments(reference,user_id,paid_at,period_end) VALUES ($1,$2,now(),now()+interval '1 month')",
				[randomUUID(), userId]
			);
		}
		const path = '/review?period=' + frequency;
		const review = await server.respond(
			new Request(new URL(path, env.BETTER_AUTH_URL), { headers: { cookie } }),
			{ getClientAddress: () => '127.0.0.1' }
		);
		const recap = await review.text();
		if (frequency === 'year')
			assert.ok(recap.replace(/\s+/g, ' ').includes('1 completion across 1 active day.'));
		const period = recap.match(/name="period" value="(\d{4}-\d{2}-\d{2})"/)?.[1];
		assert.ok(period);
		const simultaneous = await Promise.all(
			[1, 2].map(() =>
				postForm('/review?/save&period=' + frequency, {
					frequency,
					period,
					notes: 'First reflection'
				})
			)
		);
		assert.ok(simultaneous.every((response) => response.status === 200));
		const response = await postForm('/review?/save&period=' + frequency, {
			frequency,
			period,
			notes: 'Updated reflection'
		});
		assert.equal(response.status, 200);
		assert.ok((await response.text()).includes('Reflection saved.'));
		if (frequency === 'year') {
			assert.equal(
				(
					await pool.query(
						"SELECT benefit FROM reflections WHERE user_id=$1 AND frequency='year'",
						[userId]
					)
				).rows[0].benefit,
				'coaching'
			);
		}
		if (frequency === 'year' && process.env.LIVE_TESTS === '1') {
			const coached = await postForm('/review?/coach&period=year', { frequency, period });
			assert.equal(coached.status, 200);
			const edited = await postForm('/review?/experiment&period=year', {
				frequency,
				period,
				experiment: 'Read before lunch'
			});
			assert.equal(edited.status, 200);
			const history = await server.respond(
				new Request(new URL('/review?period=week', env.BETTER_AUTH_URL), { headers: { cookie } }),
				{ getClientAddress: () => '127.0.0.1' }
			);
			assert.ok((await history.text()).includes('Read before lunch'));
		}
		assert.ok((await captureHtml()).includes('class="capture-input"'));
	}
	assert.equal(
		(await pool.query('SELECT count(*)::int AS n FROM earned_ai_access WHERE user_id=$1', [userId]))
			.rows[0].n,
		2
	);
	if (process.env.LIVE_TESTS === '1') {
		await pool.query('UPDATE billing_payments SET voided=true WHERE user_id=$1', [userId]);
		await pool.query(
			"UPDATE earned_ai_access SET expires_at=now()-interval '1 minute' WHERE user_id=$1",
			[userId]
		);
		assert.ok((await captureHtml()).includes('class="capture-input"'));
		const history = await server.respond(
			new Request(new URL('/review?period=week', env.BETTER_AUTH_URL), { headers: { cookie } }),
			{ getClientAddress: () => '127.0.0.1' }
		);
		assert.ok((await history.text()).includes('Read before lunch'));
	}
	console.log('Manual create, edit, duplicate validation and repeat reflection saves passed.');
	console.log(
		'Authenticated overview, habits, journal, habit detail and system navigation rendered with real data.'
	);
} finally {
	if (userId) await pool.query('DELETE FROM "user" WHERE id=$1 AND email=$2', [userId, email]);
	await pool.end();
}
// The embedded production server owns a long-lived pool; all checks and fixture cleanup are complete.
process.exit(0);
