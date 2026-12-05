import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { getAuth } from './auth';
import { getDB } from './db';
import { localDate } from './intent';
import { POST as preview } from '../../routes/api/process-flow/+server';
import { POST as commit } from '../../routes/api/activity/+server';
import type { Preview } from '#lib/types/habits.js';

// In-process handlers: no browser automation or requests to a running local server.
vi.mock('#lib/server/env.js', () => ({ env: process.env }));
const live = process.env.LIVE_TESTS === '1';
const createdUsers: string[] = [];
let user: NonNullable<App.Locals['user']>;
let other: NonNullable<App.Locals['user']>;
const password = `Test-${randomUUID()}`;
const email = `smoke-${randomUUID()}@example.com`;

beforeAll(async () => {
	if (!live) return;
	Object.assign(process.env, parseEnv(readFileSync(process.env.LIVE_ENV_FILE ?? '.env', 'utf8')));
	// Refuse to run against a different application's database.
	if (
		!['/compoundhabits', '/compoundhabits_qa'].includes(new URL(process.env.DATABASE_URL!).pathname)
	)
		throw new Error('Use a CompoundHabits database for live tests');
	for (const address of [email, `smoke-${randomUUID()}@example.com`]) {
		const result = await getAuth().api.signUpEmail({
			body: { name: 'Disposable Smoke Test', email: address, password }
		});
		createdUsers.push(result.user.id);
		if (!user) user = result.user;
		else other = result.user;
	}
}, 60000);

afterAll(async () => {
	if (!live) return;
	// Remove only users created by this run; application rows cascade with their user.
	try {
		for (const id of createdUsers)
			await getDB().query('DELETE FROM "user" WHERE id=$1 AND name=$2', [
				id,
				'Disposable Smoke Test'
			]);
	} finally {
		await getDB().end();
	}
});

function event(
	path: string,
	body: unknown,
	actor: App.Locals['user'] = user,
	origin = 'https://compoundhabits.test'
) {
	const url = new URL(path, 'https://compoundhabits.test');
	return {
		url,
		locals: { user: actor },
		request: new Request(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', origin },
			body: JSON.stringify(body)
		})
	} as RequestEvent;
}
async function propose(text: string) {
	const response = await preview(
		event('/api/process-flow', { requestId: randomUUID(), text, timeZone: 'Africa/Johannesburg' })
	);
	expect(response.status).toBe(200);
	return (await response.json()) as Preview;
}
async function save(entry: Preview, habitId?: string, actor = user) {
	const response = await commit(
		event('/api/activity', { entryId: entry.entryId, ...(habitId ? { habitId } : {}) }, actor)
	);
	expect(response.status).toBe(200);
	return response.json();
}

it.runIf(live)(
	'asks about missing dates and continues an owned conversation without premature writes',
	async () => {
		const initial = await preview(
			event(
				'/api/process-flow',
				{
					requestId: randomUUID(),
					text: 'I walked for 20 minutes.',
					timeZone: 'Africa/Johannesburg'
				},
				other
			)
		);
		const question = (await initial.json()) as Preview;
		expect(question.proposal.type).toBe('clarify');
		await expect(
			commit(event('/api/activity', { entryId: question.entryId }, other))
		).rejects.toMatchObject({ status: 422 });
		const body = {
			requestId: randomUUID(),
			replyTo: question.entryId,
			text: 'Yesterday',
			timeZone: 'Africa/Johannesburg'
		};
		await expect(preview(event('/api/process-flow', body, user))).rejects.toMatchObject({
			status: 404
		});
		const response = await preview(event('/api/process-flow', body, other));
		const answer = (await response.json()) as Preview;
		expect(answer.proposal.type, JSON.stringify(answer.proposal)).toBe('activity');
		expect(answer.proposal.quantity).toBe(20);
		expect(answer.proposal.occurredOn).toBe(
			localDate('Africa/Johannesburg', new Date(Date.now() - 86400000))
		);
		expect(answer.text).toContain('I walked for 20 minutes.');
		expect(answer.text).toContain('Yesterday');
		const retry = await preview(event('/api/process-flow', body, other));
		expect((await retry.json()).entryId).toBe(answer.entryId);
		const resumed = await preview(
			event('/api/process-flow', { ...body, requestId: randomUUID() }, other)
		);
		expect(await resumed.json()).toMatchObject({ entryId: answer.entryId, resumed: true });
		await expect(
			preview(event('/api/process-flow', { ...body, text: 'Today' }, other))
		).rejects.toMatchObject({ status: 409 });
		const before = await getDB().query(
			'SELECT count(*) AS count FROM activities WHERE user_id=$1',
			[other.id]
		);
		expect(Number(before.rows[0].count)).toBe(0);
		const saved = await commit(
			event('/api/activity', { entryId: answer.entryId, newHabitName: 'Walking' }, other)
		);
		expect(saved.status).toBe(200);
	},
	120000
);

it.runIf(live)(
	'authenticates real accounts, rejects bad passwords, and revokes a session',
	async () => {
		await expect(
			getAuth().api.signInEmail({ body: { email, password: 'wrong-password' } })
		).rejects.toBeDefined();
		const response = await getAuth().api.signInEmail({
			body: { email, password },
			asResponse: true
		});
		expect(response.status).toBe(200);
		const cookie = response.headers
			.getSetCookie()
			.map((value) => value.split(';')[0])
			.join('; ');
		expect(cookie.length).toBeGreaterThan(0);
		const headers = new Headers({ cookie });
		const session = await getAuth().api.getSession({ headers });
		expect(session?.user.id).toBe(user.id);
		await getAuth().api.signOut({ headers });
		expect(await getAuth().api.getSession({ headers })).toBeNull();
	},
	60000
);

it.runIf(live)('blocks unauthenticated, cross-origin and malformed input', async () => {
	const body = { requestId: randomUUID(), text: 'I went running today' };
	await expect(preview(event('/api/process-flow', body, null))).rejects.toMatchObject({
		status: 401
	});
	await expect(
		preview(event('/api/process-flow', body, user, 'https://foreign.test'))
	).rejects.toMatchObject({ status: 403 });
	await expect(preview(event('/api/process-flow', { ...body, text: '' }))).rejects.toMatchObject({
		status: 400
	});
});

it.runIf(live)(
	'previews, confirms and links real Groq interpretations in Neon without duplicate or foreign writes',
	async () => {
		const system = await propose('Create a fitness system to organize my exercise habits.');
		expect(system.proposal.type).toBe('system');
		const savedSystem = await save(system);
		const habit = await propose('I want to run three times a week as part of my fitness system.');
		expect(habit.proposal.type).toBe('habit');
		expect(habit.proposal.systemId).toBe(savedSystem.createdItem.data.id);
		const beforeSave = await getDB().query(
			'SELECT count(*) AS count FROM habits WHERE user_id=$1',
			[user.id]
		);
		expect(Number(beforeSave.rows[0].count)).toBe(0);
		const savedHabit = await save(habit);
		const duplicate = await save(habit);
		expect(duplicate.createdItem.data.id).toBe(savedHabit.createdItem.data.id);

		const activity = await propose('I went jogging for 5 km yesterday.');
		expect(activity.proposal.type).toBe('activity');
		expect(activity.proposal.habitId).toBe(savedHabit.createdItem.data.id);
		expect(activity.proposal.quantity).toBe(5);
		expect(activity.proposal.occurredOn).toBe(
			localDate('Africa/Johannesburg', new Date(Date.now() - 86400000))
		);
		await expect(
			commit(event('/api/activity', { entryId: activity.entryId }, other))
		).rejects.toMatchObject({ status: 404 });
		await expect(
			commit(event('/api/activity', { entryId: activity.entryId, habitId: randomUUID() }))
		).rejects.toMatchObject({ status: 422 });
		const [saved, retried] = await Promise.all([save(activity), save(activity)]);
		expect(saved.createdItem.data.id).toBe(retried.createdItem.data.id);
		const count = await getDB().query('SELECT count(*) AS count FROM activities WHERE user_id=$1', [
			user.id
		]);
		expect(Number(count.rows[0].count)).toBe(1);
		const original = await getDB().query('SELECT text FROM entries WHERE id=$1', [
			activity.entryId
		]);
		expect(original.rows[0].text).toBe('I went jogging for 5 km yesterday.');
		await expect(
			preview(
				event('/api/process-flow', {
					requestId: activity.entryId,
					text: 'Something different',
					timeZone: 'UTC'
				})
			)
		).rejects.toMatchObject({ status: 409 });

		const unmatched = await propose('I read a book for 20 minutes today.');
		expect(unmatched.proposal.type).toBe('activity');
		expect(unmatched.proposal.habitId).toBeNull();
		await expect(
			commit(event('/api/activity', { entryId: unmatched.entryId }))
		).rejects.toMatchObject({ status: 422 });
		const newHabitResponse = await commit(
			event('/api/activity', {
				entryId: unmatched.entryId,
				newHabitName: 'Reading',
				target: { occurrences: 4, frequency: 'month', timeZone: 'UTC' }
			})
		);
		expect(newHabitResponse.status).toBe(200);
		const reading = await getDB().query('SELECT name FROM habits WHERE user_id=$1 AND name=$2', [
			user.id,
			'Reading'
		]);
		expect(reading.rowCount).toBe(1);
		const target = await getDB().query(
			"SELECT t.occurrences,t.frequency FROM habit_targets t JOIN habits h ON h.id=t.habit_id WHERE h.user_id=$1 AND h.name='Reading'",
			[user.id]
		);
		expect(target.rows).toEqual([{ occurrences: 4, frequency: 'month' }]);
		const unclear = await propose(
			'I went jogging and read a book and want to start meditating every day.'
		);
		expect(unclear.proposal.type).toBe('clarify');
		await expect(
			commit(event('/api/activity', { entryId: unclear.entryId }))
		).rejects.toMatchObject({ status: 422 });
		await expect(
			preview(
				event(
					'/api/process-flow',
					{ requestId: activity.entryId, text: 'I read today', timeZone: 'UTC' },
					other
				)
			)
		).rejects.toMatchObject({ status: 409 });
	},
	120000
);
