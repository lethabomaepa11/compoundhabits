import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parseEnv } from 'node:util';
import pg from 'pg';
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';

const env = {
	...(existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {}),
	...process.env
};
if (!env.DATABASE_URL || !env.BETTER_AUTH_SECRET) throw new Error('Configure .env first');
const pool = new pg.Pool({ connectionString: env.DATABASE_URL, connectionTimeoutMillis: 15000 });
try {
	const auth = betterAuth({
		database: pool,
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.BETTER_AUTH_URL,
		emailAndPassword: { enabled: true, minPasswordLength: 8 },
		rateLimit: { enabled: true, storage: 'database' }
	});
	const { runMigrations } = await getMigrations(auth.options);
	await runMigrations();
	const client = await pool.connect();
	try {
		await client.query('BEGIN');
		await client.query("SELECT pg_advisory_xact_lock(hashtext('compoundhabits-migrations'))");
		await client.query(
			'CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())'
		);
		const directory = new URL('../db/', import.meta.url);
		for (const file of readdirSync(directory)
			.filter((file) => /^\d+-.*\.sql$/.test(file))
			.sort()) {
			const version = file.replace(/\.sql$/, '');
			const applied = await client.query('SELECT 1 FROM schema_migrations WHERE version = $1', [
				version
			]);
			if (!applied.rowCount) {
				await client.query(readFileSync(new URL(file, directory), 'utf8'));
				await client.query('INSERT INTO schema_migrations(version) VALUES ($1)', [version]);
			}
		}
		await client.query('COMMIT');
		console.log('Better Auth and CompoundHabits migrations applied.');
	} catch (error) {
		await client.query('ROLLBACK');
		throw error;
	} finally {
		client.release();
	}
} finally {
	await pool.end();
}
