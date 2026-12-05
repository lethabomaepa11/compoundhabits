import { z } from 'zod';
import type { Habit, HabitSystem } from '#lib/types/habits.js';

const nullableText = (max: number) => z.string().trim().min(1).max(max).nullable();
export const proposalSchema = z
	.object({
		type: z.enum(['system', 'habit', 'activity', 'clarify']),
		name: nullableText(120),
		description: nullableText(1000),
		category: nullableText(80),
		systemId: z.uuid().nullable(),
		habitId: z.uuid().nullable(),
		confidence: z.number().min(0).max(1),
		message: z.string().trim().min(1).max(500),
		occurredOn: z.iso.date().nullable(),
		quantity: z.number().finite().min(0).max(1e9).nullable(),
		unit: nullableText(40),
		outcome: z.enum(['completed', 'missed']).optional()
	})
	.strict();

export const inputSchema = z
	.object({
		requestId: z.uuid(),
		text: z.string().trim().min(1).max(2000),
		replyTo: z.uuid().optional(),
		timeZone: z
			.string()
			.max(100)
			.refine((value) => {
				try {
					new Intl.DateTimeFormat('en', { timeZone: value });
					return true;
				} catch {
					return false;
				}
			})
			.default('UTC')
	})
	.refine((input) => !!input.replyTo || input.text.length >= 4, {
		message: 'Write at least four characters to start an entry.'
	});

export function validateProposal(value: unknown, habits: Habit[], systems: HabitSystem[]) {
	// Models can omit nullable fields or express absent text as an empty string.
	// Normalize absence only; never fabricate content or accept malformed IDs/dates.
	const normalized =
		value && typeof value === 'object' && !Array.isArray(value)
			? ({ ...value } as Record<string, unknown>)
			: value;
	if (normalized && typeof normalized === 'object') {
		for (const field of [
			'name',
			'description',
			'category',
			'systemId',
			'habitId',
			'occurredOn',
			'unit',
			'quantity'
		]) {
			const record = normalized as Record<string, unknown>;
			if (
				record[field] === undefined ||
				(typeof record[field] === 'string' && !record[field].trim())
			)
				record[field] = null;
		}
		const record = normalized as Record<string, unknown>;
		if (record.outcome === null) delete record.outcome;
		if (record.message == null || (typeof record.message === 'string' && !record.message.trim()))
			record.message =
				record.type === 'clarify'
					? 'What did you do, or what habit would you like to build?'
					: 'Review the details before saving.';
	}
	const proposal = proposalSchema.parse(normalized);
	if (proposal.habitId && !habits.some((habit) => habit.id === proposal.habitId)) {
		throw new Error('The proposed habit is not in the supplied context');
	}
	if (proposal.systemId && !systems.some((system) => system.id === proposal.systemId)) {
		throw new Error('The proposed system is not in the supplied context');
	}
	if (['habit', 'system'].includes(proposal.type) && !proposal.name) {
		throw new Error('A name is required to create a habit or system');
	}
	if (proposal.type === 'activity' && !proposal.occurredOn) {
		return { ...proposal, type: 'clarify' as const, message: 'When did you do this activity?' };
	}
	// Low-confidence interpretations must never become saveable guesses.
	if (proposal.type !== 'clarify' && proposal.confidence < 0.8) {
		return {
			...proposal,
			type: 'clarify' as const,
			habitId: null,
			systemId: null,
			name: null,
			description: null,
			occurredOn: null,
			quantity: null,
			unit: null,
			message: 'I am not sure I understood. What did you do, or what habit would you like to build?'
		};
	}
	return proposal;
}

export function localDate(timeZone: string, now = new Date()) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).formatToParts(now);
	const part = (name: string) => parts.find((item) => item.type === name)?.value;
	return `${part('year')}-${part('month')}-${part('day')}`;
}
