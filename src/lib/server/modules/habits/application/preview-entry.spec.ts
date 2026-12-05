import { expect, it, vi } from 'vitest';
import type { Proposal } from '#lib/types/habits.js';
import { PreviewEntry, type PreviewRepository } from './preview-entry.js';

it('resumes the latest owner-scoped review when an older question was already answered', async () => {
	const clarify: Proposal = {
		type: 'clarify',
		name: null,
		description: null,
		category: null,
		systemId: null,
		habitId: null,
		confidence: 0,
		message: 'Which habit?',
		occurredOn: null,
		quantity: null,
		unit: null
	};
	const firstText = 'I ate ice cream on Saturday.';
	const secondText = firstText + '\n\nClarification: Eating healthy';
	const latestText = secondText + '\n\nClarification: Eating healthy again';
	const entries = new Map([
		['first', { text: firstText, proposal: clarify, status: 'pending' }],
		['second', { text: secondText, proposal: clarify, status: 'pending' }],
		[
			'latest',
			{ text: latestText, proposal: { ...clarify, type: 'activity' as const }, status: 'pending' }
		]
	]);
	const links = new Map([
		['first', 'second'],
		['second', 'latest']
	]);
	const repository: PreviewRepository = {
		find: async (id) => entries.get(id),
		replyId: async (id) => links.get(id),
		context: async () => ({ habits: [], systems: [] }),
		countAttempt: async () => 0,
		releaseCapture: vi.fn(),
		store: vi.fn()
	};
	const interpret = vi.fn();
	const preview = new PreviewEntry(repository, {
		authorize: vi.fn(),
		reserve: vi.fn(),
		reportInterpretationError: vi.fn(),
		interpret
	});
	await expect(
		preview.execute({
			requestId: 'retry',
			replyTo: 'first',
			text: 'Eating healthy',
			timeZone: 'UTC'
		})
	).resolves.toMatchObject({ entryId: 'latest', text: latestText, resumed: true });
	expect(interpret).not.toHaveBeenCalled();
	expect(repository.store).not.toHaveBeenCalled();
});
