import { aiAccess } from '../../access/ai-access.js';
import scheduleTarget from '../../../../../routes/api/tracking/sql/server/with_habit_targets.sql?raw';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import type { Pool } from 'pg';
import { expect, it, vi } from 'vitest';
import { HabitTarget } from '../domain/habit-target.js';
import { currentTargets } from './postgres-progress.js';
import { PostgresTracking } from './postgres-tracking.js';
import { dispatchPushReminders } from './push-reminder-dispatcher.js';

const dependencies = vi.hoisted(() => ({ pool: null as Pool | null, send: vi.fn() }));
vi.mock('#lib/server/db.js', () => ({ getDB: () => dependencies.pool }));
vi.mock('#lib/server/env.js', () => ({ env: {} }));
vi.mock('web-push', () => ({ sendNotification: dependencies.send }));

function migration(name: string) {
	return readFileSync(new URL('../../../../../../db/' + name, import.meta.url), 'utf8');
}

it('keeps reviewed records, deduplicates a manual save and reverses only the owned completion', async () => {
	const db = new PGlite();
	const client = {
		async query(sql: string, values?: unknown[]) {
			const result = await db.query(sql, values);
			return { ...result, rowCount: result.affectedRows ?? result.rows.length };
		},
		release() {}
	};
	const pool = { connect: async () => client, query: client.query } as unknown as Pool;
	dependencies.pool = pool;
	try {
		await db.exec(
			`CREATE TABLE "user"(id text PRIMARY KEY, "createdAt" timestamptz DEFAULT now()); INSERT INTO "user"(id) VALUES ('owner'),('other');`
		);
		await db.exec(migration('001-initial.sql'));
		await db.exec(migration('003-billing.sql'));
		const old = await db.query<{ id: string }>(
			"INSERT INTO habits(user_id,name) VALUES ('owner','Existing') RETURNING id"
		);
		const oldEntry = crypto.randomUUID();
		await db.query(
			"INSERT INTO entries(id,user_id,text,proposal) VALUES ($1,'owner','Old entry','{}')",
			[oldEntry]
		);
		await db.query(
			"INSERT INTO activities(user_id,habit_id,entry_id,text,occurred_on) VALUES ('owner',$1,$2,'Old entry','2026-11-05')",
			[old.rows[0].id, oldEntry]
		);

		for (const name of [
			'006-manual-activities.sql',
			'007-earned-ai-access.sql',
			'008-reflections.sql',
			'009-reminders.sql',
			'010-reminder-reward-link.sql',
			'011-reflection-coaching.sql',
			'012-reminder-push.sql',
			'013-habit-read-functions.sql',
			'014-activity-outcomes.sql',
			'015-app-reminders.sql'
		])
			await db.exec(migration(name));

		await db.query(`UPDATE "user" SET "createdAt"='2026-11-01T00:00:00Z' WHERE id='owner'`);
		expect((await aiAccess('owner', new Date('2026-11-07T23:59:59.999Z'))).active).toBe(true);
		expect((await aiAccess('owner', new Date('2026-11-08T00:00:00Z'))).active).toBe(false);
		const tracking = new PostgresTracking(pool, 'owner');
		const command = {
			requestId: crypto.randomUUID(),
			date: '2026-12-04',
			note: '',
			habit: { name: 'Manual', target: new HabitTarget(1, 'week') }
		};
		await expect(tracking.record({ ...command, reminder: true })).rejects.toMatchObject({
			status: 409
		});
		for (const table of ['habit_targets', 'manual_activity_receipts']) {
			expect((await db.query('SELECT count(*)::int AS n FROM ' + table)).rows).toEqual([{ n: 0 }]);
		}
		expect((await db.query("SELECT name FROM habits WHERE user_id='owner'")).rows).toEqual([
			{ name: 'Existing' }
		]);
		const id = await tracking.record(command);
		await expect(tracking.record(command)).resolves.toBe(id);
		await expect(tracking.record({ ...command, note: 'changed' })).rejects.toMatchObject({
			status: 409
		});
		await expect(new PostgresTracking(pool, 'other').undo(id)).rejects.toMatchObject({
			status: 404
		});
		expect(await currentTargets(pool, 'owner', '2026-12-04')).toMatchObject([
			{ completed: 1, streak: 1, points: 6 }
		]);
		expect(await currentTargets(pool, 'owner', '2026-12-07')).toMatchObject([
			{ completed: 0, streak: 1 }
		]);
		const manual = (
			await db.query<{ id: string }>(
				"SELECT id FROM habits WHERE user_id='owner' AND name='Manual'"
			)
		).rows[0].id;
		const setback = await db.query<{ id: string }>(
			"INSERT INTO activities(user_id,habit_id,source,text,occurred_on,outcome) VALUES ('owner',$1,'manual','Slept at 1 AM','2026-12-04','missed') RETURNING id",
			[manual]
		);
		expect(await currentTargets(pool, 'owner', '2026-12-04')).toMatchObject([
			{ completed: 1, streak: 1, points: 6 }
		]);
		await db.query('DELETE FROM activities WHERE id=$1', [setback.rows[0].id]);
		await db.query(scheduleTarget, ['owner', manual, '2026-12-04', 'month', 8]);
		expect(await currentTargets(pool, 'owner', '2026-12-06')).toMatchObject([
			{ frequency: 'week', occurrences: 1 }
		]);
		expect(await currentTargets(pool, 'owner', '2026-12-07')).toMatchObject([
			{ frequency: 'month', occurrences: 8, completed: 0 }
		]);
		await tracking.undo(id);
		expect(await currentTargets(pool, 'owner', '2026-12-04')).toMatchObject([
			{ completed: 0, streak: 0, points: 0 }
		]);
		expect(
			(await db.query('SELECT entry_id,source FROM activities WHERE reversed_at IS NULL')).rows
		).toEqual([{ entry_id: oldEntry, source: 'reviewed' }]);
		await expect(
			tracking.record({ ...command, requestId: crypto.randomUUID() })
		).rejects.toMatchObject({ status: 409 });
		expect(
			(await db.query('SELECT count(*)::int AS count FROM manual_activity_receipts')).rows
		).toEqual([{ count: 1 }]);
		await db.query(
			"INSERT INTO habit_reminders(user_id,habit_id,local_time,weekdays) VALUES ('owner',$1,'00:00',ARRAY[1,2,3,4,5,6,7]::smallint[])",
			[old.rows[0].id]
		);
		await db.query(
			"INSERT INTO reminder_push_subscriptions(endpoint,user_id,p256dh,auth,time_zone) VALUES ('https://fcm.googleapis.com/demo','owner','demo','demo','UTC')"
		);
		await expect(dispatchPushReminders()).resolves.toEqual({ claimed: 1, delivered: 1 });
		await expect(dispatchPushReminders()).resolves.toEqual({ claimed: 0, delivered: 0 });
		expect(dependencies.send).toHaveBeenCalledTimes(1);
		await db.query(
			"INSERT INTO app_reminder_settings(user_id,enabled,times) VALUES ('owner',true,ARRAY[localtime - interval '1 minute',localtime + interval '1 minute',localtime + interval '2 minutes'])"
		);
		await expect(dispatchPushReminders()).resolves.toEqual({ claimed: 1, delivered: 1 });
		await expect(dispatchPushReminders()).resolves.toEqual({ claimed: 0, delivered: 0 });
		expect(dependencies.send).toHaveBeenLastCalledWith(
			expect.anything(),
			'{"tag":"daily-reflection-1"}',
			expect.anything()
		);
	} finally {
		await db.close();
	}
}, 15000);
