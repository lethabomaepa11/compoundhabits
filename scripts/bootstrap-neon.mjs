import { readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

// Provision a separate database without accessing the source application's tables.
const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/bootstrap-neon.mjs <source-env-file>');
const sourceEnv = parseEnv(readFileSync(source, 'utf8'));
const connection = new URL(sourceEnv.DATABASE_URL);
if (!connection.hostname.endsWith('.neon.tech')) throw new Error('Expected a Neon connection');
connection.hostname = connection.hostname.replace('-pooler.', '.');
connection.searchParams.set('sslmode', 'verify-full');
const client = new pg.Client({ connectionString: connection.href, connectionTimeoutMillis: 15000 });
try {
	await client.connect();
	const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
		'compoundhabits'
	]);
	if (!existing.rowCount) await client.query('CREATE DATABASE compoundhabits');
	connection.pathname = '/compoundhabits';
	const localEnv = parseEnv(readFileSync('.env', 'utf8'));
	const values = {
		DATABASE_URL: connection.href,
		BETTER_AUTH_SECRET: localEnv.BETTER_AUTH_SECRET || randomBytes(32).toString('hex'),
		BETTER_AUTH_URL: localEnv.BETTER_AUTH_URL || 'http://127.0.0.1:5173',
		GROQ_API_KEY: localEnv.GROQ_API_KEY || sourceEnv.GROQ_API_KEY || '',
		GROQ_MODEL: 'openai/gpt-oss-20b'
	};
	writeFileSync(
		'.env',
		Object.entries(values)
			.map(([key, value]) => `${key}=${JSON.stringify(value)}`)
			.join('\n') + '\n'
	);
	console.log('Configured separate compoundhabits database on Neon. Credentials remain in .env.');
} catch (error) {
	console.error('Neon provisioning failed:', error.code || 'connection error');
	process.exitCode = 1;
} finally {
	await client.end();
}
