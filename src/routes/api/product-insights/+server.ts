import { json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import { recordMilestone, saveProductFeedback } from '#lib/server/product-insights.js';
import { feedbackReasons } from '#lib/types/product-insights.js';

const feedback = z
	.strictObject({
		action: z.literal('feedback'),
		id: z.uuid(),
		context: z.enum(['review', 'settings', 'save_error']),
		rating: z.enum(['yes', 'partly', 'no', 'report']),
		reason: z.enum(Object.keys(feedbackReasons) as Array<keyof typeof feedbackReasons>).optional(),
		note: z.string().trim().max(500).optional()
	})
	.refine((input) =>
		input.context === 'review'
			? input.rating === 'yes'
				? !input.reason && !input.note
				: input.rating !== 'report' && !!input.reason
			: input.rating === 'report' && !!input.note && !input.reason
	);

const inputSchema = z.union([feedback, z.strictObject({ action: z.literal('review_shown') })]);

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, inputSchema);
	if (input.action === 'feedback') await saveProductFeedback(user.id, input);
	else await recordMilestone(user.id, 'review_shown');
	return json({ success: true });
};
