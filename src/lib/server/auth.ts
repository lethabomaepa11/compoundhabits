import { betterAuth } from 'better-auth';
import { env } from '#lib/server/env.js';
import { getDB } from './db';

function createAuth() {
	if (!env.BETTER_AUTH_SECRET || !env.BETTER_AUTH_URL) {
		throw new Error('BETTER_AUTH_SECRET and BETTER_AUTH_URL must be configured');
	}
	return betterAuth({
		appName: 'CompoundHabits',
		baseURL: env.BETTER_AUTH_URL,
		secret: env.BETTER_AUTH_SECRET,
		advanced: { ipAddress: { ipAddressHeaders: ['x-compound-client-ip'] } },
		database: getDB(),
		emailAndPassword: { enabled: true, minPasswordLength: 8 },
		rateLimit: { enabled: true, storage: 'database' }
	});
}
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
	return (instance ??= createAuth());
}
