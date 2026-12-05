import { authMethods } from '#lib/server/auth-delivery.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => ({
	methods: authMethods(),
	signInFailed: url.searchParams.has('error')
});
