import select_schema_migrations from './sql/server/select_schema_migrations.sql?raw';
import { json } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.js';

export const GET = async () => {
	try {
		await getDB().query(select_schema_migrations);
		return json({ ok: true, database: 'connected' });
	} catch {
		return json({ ok: false, database: 'unavailable' }, { status: 503 });
	}
};
