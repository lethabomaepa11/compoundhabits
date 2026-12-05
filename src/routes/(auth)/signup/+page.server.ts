import { authMethods } from '#lib/server/auth-delivery.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ methods: authMethods() });
