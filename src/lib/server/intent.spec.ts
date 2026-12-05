import { describe, expect, it } from 'vitest';
import { inputSchema, localDate, validateProposal } from './intent';
import { applyOpeningDate } from './reflect';

it('keeps the opening reflection date with each activity without dating future plans', () => {
	const items = [
		{ kind: 'completed', text: 'Drank 750 ml of water.' },
		{ kind: 'setback', text: 'Skipped meditation.' },
		{ kind: 'plan', text: 'Review the budget tomorrow.' }
	];
	expect(
		applyOpeningDate(items, 'Today was honestly a bit all over the place.', '2026-12-05')
	).toEqual([
		{ kind: 'completed', text: 'On 2026-12-05: Drank 750 ml of water.' },
		{ kind: 'setback', text: 'On 2026-12-05: Skipped meditation.' },
		items[2]
	]);
	expect(applyOpeningDate(items, 'Today I walked. Yesterday I ran.', '2026-12-05')).toEqual(items);
});

const habit = {
	id: 'c07e9b49-9391-4fde-8f40-f9cc5151ce52',
	name: 'Run',
	description: '',
	system_id: null
};
const proposal = {
	type: 'activity',
	name: null,
	description: null,
	category: null,
	systemId: null,
	habitId: habit.id,
	confidence: 0.95,
	message: 'Log your run.',
	occurredOn: '2026-11-04',
	quantity: 5,
	unit: 'km'
};

describe('intent validation', () => {
	it('normalizes empty optional fields without inventing values', () => {
		const result = validateProposal(
			{
				...proposal,
				type: 'clarify',
				name: '',
				description: ' ',
				unit: '',
				habitId: '',
				occurredOn: ''
			},
			[],
			[]
		);
		expect(result.name).toBeNull();
		expect(result.occurredOn).toBeNull();
		expect(result.type).toBe('clarify');
	});
	it('rejects fabricated or foreign record IDs', () => {
		expect(() => validateProposal(proposal, [], [])).toThrow('not in the supplied context');
	});
	it('accepts a concrete habit when the provider omits irrelevant fields', () => {
		const idea = validateProposal(
			{
				type: 'habit',
				name: 'Ask one question in a meeting',
				confidence: 0.99,
				message: 'Choose how often.',
				outcome: null
			},
			[],
			[]
		);
		expect(idea).toMatchObject({ type: 'habit', occurredOn: null, quantity: null, habitId: null });
	});
	it('turns an uncertain interpretation into a question, never a saveable guess', () => {
		const result = validateProposal({ ...proposal, confidence: 0.5 }, [habit], []);
		expect(result.habitId).toBeNull();
		expect(result.type).toBe('clarify');
		expect(result.occurredOn).toBeNull();
	});
	it('rejects malformed model output rather than silently saving it', () => {
		expect(() =>
			validateProposal({ ...proposal, type: 'delete', confidence: 2 }, [habit], [])
		).toThrow();
		expect(() =>
			validateProposal({ ...proposal, occurredOn: '2026-02-30' }, [habit], [])
		).toThrow();
		expect(() => validateProposal({ ...proposal, quantity: -5 }, [habit], [])).toThrow();
		expect(() => validateProposal({ ...proposal, type: 'habit', name: null }, [habit], [])).toThrow(
			'name'
		);
	});
	it('uses the user timezone across a UTC date boundary', () => {
		const now = new Date('2026-11-04T23:30:00Z');
		expect(localDate('Africa/Johannesburg', now)).toBe('2026-11-05');
		expect(localDate('America/New_York', now)).toBe('2026-11-04');
	});
	it('accepts short conversational replies but not short standalone entries', () => {
		const input = { requestId: habit.id, text: '5', replyTo: habit.id };
		expect(inputSchema.safeParse(input).success).toBe(true);
		expect(inputSchema.safeParse({ ...input, replyTo: undefined }).success).toBe(false);
	});
	it('rejects blank, oversized, and invalid timezone input', () => {
		const input = { requestId: habit.id, text: '    ', timeZone: 'Africa/Johannesburg' };
		expect(inputSchema.safeParse(input).success).toBe(false);
		expect(inputSchema.safeParse({ ...input, text: 'x'.repeat(2001) }).success).toBe(false);
		expect(
			inputSchema.safeParse({ ...input, text: 'went running', timeZone: 'bad/timezone' }).success
		).toBe(false);
	});
});
