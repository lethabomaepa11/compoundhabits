import { env } from '#lib/server/env.js';
import { Pool } from 'pg';

let pool: Pool | undefined;
export function getDB() {
	if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
	pool ??= new Pool({
		connectionString: env.DATABASE_URL,
		max: 5,
		connectionTimeoutMillis: 15000,
		idleTimeoutMillis: 30000
	});
	return pool;
}
