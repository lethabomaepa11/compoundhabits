import { describe, expect, it } from 'vitest';
import { dateKey, daySeries } from './progress';
describe('calendar progress', () => {
	it('counts actual dates, fills gaps and crosses month boundaries', () => {
		const result = daySeries(
			[
				{ day: '2026-10-31', count: 3 },
				{ day: '2026-11-02', count: 1 }
			],
			'2026-11-04'
		);
		expect(result.map((day) => day.day)).toEqual([
			'2026-10-29',
			'2026-10-30',
			'2026-10-31',
			'2026-11-01',
			'2026-11-02',
			'2026-11-03',
			'2026-11-04'
		]);
		expect(result.map((day) => day.count)).toEqual([0, 0, 3, 0, 1, 0, 0]);
	});
	it('uses the device timezone around midnight rather than UTC day', () => {
		expect(dateKey(new Date('2026-11-04T23:30:00Z'), 'Africa/Johannesburg')).toBe('2026-11-05');
		expect(dateKey(new Date('2026-11-04T23:30:00Z'), 'America/New_York')).toBe('2026-11-04');
	});
});
