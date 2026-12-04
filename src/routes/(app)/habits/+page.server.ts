import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = ({ locals }) => {
	if (!locals.user) redirect(303, '/login');
};

import { saveDetails } from '#lib/server/modules/habits/application/edit-details.js';
export const actions = { details: saveDetails('createSystem') };
