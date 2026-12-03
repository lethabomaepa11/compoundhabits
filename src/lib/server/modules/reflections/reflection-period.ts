export type ReflectionFrequency = 'week' | 'month' | 'year';

export function previousPeriod(frequency: ReflectionFrequency, today: string) {
	const current = new Date(today + 'T00:00:00Z');
	if (frequency === 'week')
		current.setUTCDate(current.getUTCDate() - ((current.getUTCDay() + 6) % 7));
	else if (frequency === 'month') current.setUTCDate(1);
	else current.setUTCMonth(0, 1);
	const end = current.toISOString().slice(0, 10);
	if (frequency === 'week') current.setUTCDate(current.getUTCDate() - 7);
	else if (frequency === 'month') current.setUTCMonth(current.getUTCMonth() - 1);
	else current.setUTCFullYear(current.getUTCFullYear() - 1);
	return { start: current.toISOString().slice(0, 10), end };
}
