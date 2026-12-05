import { error, json, type RequestHandler } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.js';
import { inputSchema } from '#lib/server/intent.js';
import { interpret } from '#lib/server/interpret.js';
import { readBody, requireSameOrigin, requireUser } from '#lib/server/http.js';
import {
	PreviewEntry,
	PreviewError
} from '#lib/server/modules/habits/application/preview-entry.js';
import { PostgresPreviewRepository } from '#lib/server/modules/habits/infrastructure/postgres-preview.js';
import { ZodError } from 'zod';
import { reserveCapture } from '#lib/server/billing.js';
import { recordMilestone } from '#lib/server/product-insights.js';

function reportInterpretationError(cause: unknown) {
	// Log diagnostic codes only; never log credentials, the user's entry or model content.
	const detail = cause as { name?: string; status?: number; code?: string };
	console.error('Entry interpretation failed', {
		name: detail?.name,
		status: detail?.status,
		code: detail?.code,
		issues:
			cause instanceof ZodError
				? cause.issues.map(({ path, code }) => ({ path: path.join('.'), code }))
				: undefined
	});
}

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	requireSameOrigin(event);
	const input = await readBody(event.request, inputSchema);
	if (!input.replyTo) await recordMilestone(user.id, 'capture_submitted');
	const preview = new PreviewEntry(new PostgresPreviewRepository(getDB(), user.id), {
		authorize: async () => {},
		interpret,
		reserve: (requestId) => reserveCapture(user.id, requestId),
		reportInterpretationError
	});
	try {
		return json(await preview.execute(input));
	} catch (cause) {
		if (cause instanceof PreviewError) error(cause.status, cause.message);
		throw cause;
	}
};
