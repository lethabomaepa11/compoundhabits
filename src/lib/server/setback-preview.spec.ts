import { expect, it } from 'vitest';
import { previewNamedStreakSetback } from './setback-preview.js';

const text =
	'Caved on half a tub of ice cream after a stressful client call on Saturday, breaking the Clean Eating streak.';
const zone = 'Africa/Johannesburg';
const now = new Date('2026-12-07T09:00:00Z');
const habit = { id: 'owned', name: 'Eating healthy', system_id: null, description: '' };

it('carries the first report and a repeated habit reply into a dated setback', () => {
	expect(
		previewNamedStreakSetback(
			text + '\n\nClarification: Eating healthy\n\nClarification: eating healthy',
			zone,
			[habit],
			now
		)
	).toMatchObject({
		type: 'activity',
		outcome: 'missed',
		habitId: habit.id,
		occurredOn: '2026-12-05'
	});
});

it('lets the user select a habit when the explicit setback has no unique match', () => {
	expect(previewNamedStreakSetback(text, zone, [habit], now)).toMatchObject({
		type: 'activity',
		outcome: 'missed',
		habitId: null,
		occurredOn: '2026-12-05'
	});
	expect(previewNamedStreakSetback('I had ice cream.', zone, [habit], now)).toBeUndefined();
});
