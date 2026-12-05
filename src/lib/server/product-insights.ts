import { getDB } from './db.js';
import type { ProductFeedback } from '#lib/types/product-insights.js';

export async function recordMilestone(owner: string, stage: 'capture_submitted' | 'review_shown') {
	try {
		await getDB().query(
			'INSERT INTO activation_milestones (user_id, stage) VALUES ($1, $2) ON CONFLICT DO NOTHING',
			[owner, stage]
		);
	} catch {
		console.warn('Could not record activation milestone', { stage });
	}
}

export async function saveProductFeedback(owner: string, feedback: ProductFeedback) {
	await getDB().query(
		`INSERT INTO product_feedback (user_id, id, context, rating, reason, note)
		 VALUES ($1, $2, $3, $4, $5, $6)
		 ON CONFLICT (user_id, id) DO NOTHING`,
		[
			owner,
			feedback.id,
			feedback.context,
			feedback.rating,
			feedback.reason ?? null,
			feedback.note || null
		]
	);
}
