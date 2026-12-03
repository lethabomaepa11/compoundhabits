import type { LayoutServerLoad } from './$types';
export const load: LayoutServerLoad = ({ locals }) => ({
	profile: locals.user,
	isLoggedIn: !!locals.user
});
