import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import pg from 'pg';

const origin = 'https://compoundhabits.mosaictalent.co.za';
const env = parseEnv(readFileSync('.env', 'utf8'));
assert.equal(new URL(env.DATABASE_URL).pathname, '/compoundhabits');
const pool = new pg.Pool({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 15000 });
const email = `production-check-${randomUUID()}@example.com`;
const password = `Test-${randomUUID()}`;
let userId;
let cookie = '';
async function request(path, body) {
	const response = await fetch(origin + path, {
		method: body ? 'POST' : 'GET',
		headers: {
			...(cookie ? { cookie } : {}),
			...(body ? { 'Content-Type': 'application/json', origin } : {})
		},
		...(body ? { body: JSON.stringify(body) } : {}),
		redirect: 'manual',
		signal: AbortSignal.timeout(60000)
	});
	return response;
}
try {
	for (const path of [
		'/',
		'/login',
		'/signup',
		'/api/health',
		'/whats-new',
		'/manifest.webmanifest',
		'/service-worker.js',
		'/marketing/compoundhabits-ad-banner.png'
	]) {
		const response = await request(path);
		assert.equal(response.status, 200, path);
		if (path === '/api/health') assert.equal((await response.json()).database, 'connected');
		else await response.arrayBuffer();
		console.log(`HTTPS ${path}: passed`);
	}
	const signup = await request('/api/auth/sign-up/email', {
		email,
		password,
		name: 'Production Check'
	});
	assert.ok([200, 201].includes(signup.status), `Signup: ${signup.status}`);
	userId = (await signup.json()).user.id;
	const cookies = signup.headers.getSetCookie();
	assert.ok(
		cookies.some((value) => /;\s*Secure/i.test(value)),
		'Secure production session cookie'
	);
	cookie = cookies.map((value) => value.split(';')[0]).join('; ');
	for (const path of ['/', '/habits', '/journal', '/capture', '/billing']) {
		const response = await request(path);
		assert.equal(response.status, 200, path);
		assert.equal(response.headers.get('cache-control'), 'private, no-store');
		await response.text();
	}
	const waitlist = await request('/api/billing/waitlist', { monthlyPriceCents: 4900 });
	assert.equal(waitlist.status, 200, 'Waitlist join');
	assert.equal(
		(await request('/api/billing/waitlist', { monthlyPriceCents: 4900 })).status,
		200,
		'Waitlist duplicate retry'
	);
	const waitlistCount = await pool.query(
		'SELECT count(*)::int AS count FROM pro_waitlist WHERE user_id=$1',
		[userId]
	);
	assert.equal(waitlistCount.rows[0].count, 1, 'Only one waitlist entry per account');
	const planPage = await request('/billing');
	const planHtml = await planPage.text();
	assert.ok(planHtml.includes('on the Pro waitlist'));
	assert.ok(!planHtml.includes('Private waitlist overview'), 'Private owner metrics stay hidden');
	const leave = await fetch(origin + '/api/billing/waitlist', {
		method: 'DELETE',
		headers: { cookie, origin }
	});
	assert.equal(leave.status, 200, 'Waitlist withdrawal');
	const remaining = await pool.query(
		'SELECT count(*)::int AS count FROM pro_waitlist WHERE user_id=$1',
		[userId]
	);
	assert.equal(remaining.rows[0].count, 0);
	console.log('Waitlist join, duplicate prevention, withdrawal and private metrics checks passed.');
	const interpretation = await request('/api/process-flow', {
		text: 'I walked for 20 minutes today.',
		requestId: randomUUID(),
		timeZone: 'Africa/Johannesburg'
	});
	assert.equal(interpretation.status, 200, `Interpretation: ${interpretation.status}`);
	const preview = await interpretation.json();
	assert.equal(preview.proposal.type, 'activity');
	const saved = await request('/api/activity', {
		entryId: preview.entryId,
		newHabitName: 'Daily walking'
	});
	assert.equal(saved.status, 200, `Save: ${saved.status}`);
	assert.equal((await saved.json()).success, true);
	const journal = await request('/journal');
	assert.ok((await journal.text()).includes('I walked for 20 minutes today.'));
	const questionResponse = await request('/api/process-flow', {
		text: 'I walked for 20 minutes.',
		requestId: randomUUID(),
		timeZone: 'Africa/Johannesburg'
	});
	assert.equal(questionResponse.status, 200);
	const question = await questionResponse.json();
	assert.equal(question.proposal.type, 'clarify');
	const replyResponse = await request('/api/process-flow', {
		text: 'Yesterday',
		replyTo: question.entryId,
		requestId: randomUUID(),
		timeZone: 'Africa/Johannesburg'
	});
	assert.equal(replyResponse.status, 200);
	const reply = await replyResponse.json();
	assert.equal(reply.proposal.type, 'activity');
	assert.equal(reply.proposal.quantity, 20);
	assert.ok(reply.text.includes('Yesterday'));
	console.log('Production conversational clarification passed.');
	const signout = await request('/api/auth/sign-out', {});
	assert.equal(signout.status, 200);
	cookie = '';
	const login = await request('/api/auth/sign-in/email', { email, password });
	assert.equal(login.status, 200, 'Login');
	cookie = login.headers
		.getSetCookie()
		.map((value) => value.split(';')[0])
		.join('; ');
	assert.equal((await request('/api/auth/sign-out', {})).status, 200);
	console.log(
		'Production signup, login, private pages, Groq interpretation, save, journal and logout passed.'
	);
} finally {
	// Only remove the disposable account created by this exact run.
	if (userId) await pool.query('DELETE FROM "user" WHERE id=$1 AND email=$2', [userId, email]);
	await pool.end();
}
