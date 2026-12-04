import select_compoundhabits_ai_access from './sql/ai-access/select_compoundhabits_ai_access.sql?raw';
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
	}>(select_compoundhabits_ai_access, [ownerId]);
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
