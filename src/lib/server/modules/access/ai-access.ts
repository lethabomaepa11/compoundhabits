import { getDB } from '#lib/server/db.js';

const sevenDays = 7 * 24 * 60 * 60 * 1000;

export function trialEnd(createdAt: Date) {
	return new Date(createdAt.getTime() + sevenDays);
}

export async function aiAccess(ownerId: string, now = new Date()) {
	const result = await getDB().query<{
		created_at: Date;
		paid_until: Date | null;
		earned_until: Date | null;
	}>(
		`SELECT
			u."createdAt" AS created_at,
			(SELECT max(period_end) FROM billing_payments WHERE user_id=$1 AND NOT voided) AS paid_until,
			(SELECT max(expires_at) FROM earned_ai_access WHERE user_id=$1) AS earned_until
			FROM "user" u WHERE u.id=$1`,
		[ownerId]
	);
	const {
		created_at: createdAt,
		paid_until: paidUntil,
		earned_until: earnedUntil
	} = result.rows[0];
	const trialUntil = trialEnd(createdAt);
	const end = Math.max(
		trialUntil.getTime(),
		paidUntil?.getTime() ?? 0,
		earnedUntil?.getTime() ?? 0
	);
	return { active: now.getTime() < end, until: new Date(end).toISOString() };
}
