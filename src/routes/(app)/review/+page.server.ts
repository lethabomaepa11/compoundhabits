import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { localDate } from '#lib/server/intent.js';
import { aiAccess, trialEnd } from '#lib/server/modules/access/ai-access.js';
import { previousPeriod } from '#lib/server/modules/reflections/reflection-period.js';
import type { Actions, PageServerLoad } from './$types';

const frequencySchema = z.enum(['week', 'month', 'year']);
const days = { week: 1, month: 2, year: 3 };
const reviewInput = z.object({
	frequency: frequencySchema,
	period: z.iso.date(),
	notes: z.string().trim().max(4000)
});
function today(timeZone?: string) {
	try {
		return localDate(timeZone || 'UTC');
	} catch {
		return localDate('UTC');
	}
}

export const load: PageServerLoad = async ({ locals, cookies, url }) => {
	if (!locals.user) redirect(303, '/login');
	const owner = locals.user.id;
	const frequency = frequencySchema.catch('week').parse(url.searchParams.get('period'));
	const period = previousPeriod(frequency, today(cookies.get('habit-time-zone')));
	const [metrics, saved, history] = await Promise.all([
		getDB().query<{ entries: number; days: number; months: number }>(
			`SELECT count(*)::int AS entries,count(DISTINCT occurred_on)::int AS days,
			 count(DISTINCT date_trunc('month',occurred_on))::int AS months
			 FROM activities WHERE user_id=$1 AND occurred_on >= $2 AND occurred_on < $3 AND reversed_at IS NULL`,
			[owner, period.start, period.end]
		),
		getDB().query<{ notes: string; benefit: string }>(
			'SELECT notes,benefit FROM reflections WHERE user_id=$1 AND frequency=$2 AND period_start=$3',
			[owner, frequency, period.start]
		),
		getDB().query<{ frequency: string; period_start: string; notes: string }>(
			'SELECT frequency,period_start::text,notes FROM reflections WHERE user_id=$1 ORDER BY period_start DESC LIMIT 50',
			[owner]
		)
	]);
	return {
		frequency,
		period,
		metrics: metrics.rows[0],
		saved: saved.rows[0] ?? null,
		history: history.rows
	};
};

export const actions: Actions = {
	default: async ({ locals, cookies, request }) => {
		if (!locals.user) redirect(303, '/login');
		const owner = locals.user.id;
		const input = reviewInput.safeParse(Object.fromEntries(await request.formData()));
		if (!input.success) return fail(400, { message: 'Check your reflection and try again.' });
		const { frequency, period, notes } = input.data;
		if (previousPeriod(frequency, today(cookies.get('habit-time-zone'))).start !== period)
			return fail(409, { message: 'The review period changed. Refresh and try again.' });

		const db = await getDB().connect();
		try {
			await db.query('BEGIN');
			const account = await db.query<{ created_at: Date; paid: boolean }>(
				`SELECT "createdAt" AS created_at, EXISTS (
				 SELECT 1 FROM billing_payments WHERE user_id=$1 AND NOT voided AND period_end>now()
				) AS paid FROM "user" WHERE id=$1 FOR UPDATE`,
				[owner]
			);
			const { created_at, paid } = account.rows[0];
			const benefit = paid ? 'coaching' : 'ai-days';
			const inserted = await db.query(
				'INSERT INTO reflections(user_id,frequency,period_start,notes,benefit) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
				[owner, frequency, period, notes, benefit]
			);
			if (!inserted.rowCount) {
				await db.query(
					'UPDATE reflections SET notes=$4 WHERE user_id=$1 AND frequency=$2 AND period_start=$3',
					[owner, frequency, period, notes]
				);
			} else if (!paid) {
				await db.query(
					`INSERT INTO earned_ai_access(user_id,reason,expires_at)
					 SELECT $1,$2,greatest(now(),$3::timestamptz,max(expires_at)) + $4 * interval '1 day'
					 FROM earned_ai_access WHERE user_id=$1`,
					[owner, frequency + ':' + period, trialEnd(created_at), days[frequency]]
				);
			}
			await db.query('COMMIT');
			const access = await aiAccess(owner);
			return {
				message:
					inserted.rowCount && !paid
						? 'Reflection saved. AI access through ' + access.until.slice(0, 10) + '.'
						: 'Reflection saved.'
			};
		} catch (cause) {
			await db.query('ROLLBACK');
			throw cause;
		} finally {
			db.release();
		}
	}
};
