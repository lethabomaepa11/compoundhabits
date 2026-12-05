import { betterAuth } from 'better-auth';
import { makeSignature } from 'better-auth/crypto';

export async function createSmokeSession(pool, env, { email, name }) {
	const auth = betterAuth({
		database: pool,
		baseURL: env.BETTER_AUTH_URL,
		secret: env.BETTER_AUTH_SECRET
	});
	const context = await auth.$context;
	const user = await context.internalAdapter.createUser({ email, name, emailVerified: true });
	try {
		const { token } = await context.internalAdapter.createSession(user.id);
		const signature = await makeSignature(token, env.BETTER_AUTH_SECRET);
		return {
			userId: user.id,
			cookie:
				context.authCookies.sessionToken.name + '=' + encodeURIComponent(token + '.' + signature)
		};
	} catch (error) {
		await pool.query('DELETE FROM "user" WHERE id = $1 AND email = $2', [user.id, email]);
		throw error;
	}
}
