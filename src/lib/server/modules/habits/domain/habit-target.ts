export class HabitTarget {
	constructor(
		readonly occurrences: number,
		readonly frequency: 'week' | 'month'
	) {
		if (!Number.isInteger(occurrences) || occurrences < 1 || occurrences > 2147483647)
			throw new RangeError('A habit target requires a positive whole number.');
		if (frequency !== 'week' && frequency !== 'month')
			throw new RangeError('Choose a weekly or monthly target.');
	}
}
