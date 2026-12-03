import { json } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.js';

export const GET = async () => {
	try {
		await getDB().query('SELECT 1 FROM schema_migrations LIMIT 1');
		return json({ ok: true, database: 'connected' });
	} catch {
		return json({ ok: false, database: 'unavailable' }, { status: 503 });
	}
};
