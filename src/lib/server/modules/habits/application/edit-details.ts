import { fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import { getDB } from '#lib/server/db.js';
import { requireUser } from '#lib/server/http.js';
import editHabit from '../infrastructure/sql/edit-habit.sql?raw';
import editSystem from '../infrastructure/sql/edit-system.sql?raw';
import createSystem from '../infrastructure/sql/create-system.sql?raw';

const details = z.object({
	name: z.string().trim().min(1).max(120),
	description: z.string().trim().max(2000)
});

export function saveDetails(operation: 'editHabit' | 'editSystem' | 'createSystem') {
	return async (event: RequestEvent) => {
		const user = requireUser(event);
		const fields = Object.fromEntries(await event.request.formData());
		const parsed = details.safeParse(fields);
		if (!parsed.success) return fail(400, { message: 'Enter a name of up to 120 characters and a description of up to 2,000.', fields });
		const { name, description } = parsed.data;
		const values = [user.id, name, description];
		if (operation !== 'createSystem') {
			const id = operation === 'editHabit' ? event.params.slug : event.params.systemId;
			if (!id || !z.uuid().safeParse(id).success) return fail(404, { message: 'Item unavailable.', fields });
			values.push(id);
		}
		const query = { editHabit, editSystem, createSystem }[operation];
		let id: string;
		try {
			const result = await getDB().query<{ id: string }>(query, values);
			if (!result.rows[0]) return fail(404, { message: 'Item unavailable.', fields });
			id = result.rows[0].id;
		} catch (cause) {
			if (cause instanceof Error && 'code' in cause && cause.code === '23505')
				return fail(409, { message: 'That name is already in use. Choose another.', fields });
			throw cause;
		}
		redirect(303, operation === 'editHabit' ? '/habit/' + id : '/systems/' + id);
	};
}
