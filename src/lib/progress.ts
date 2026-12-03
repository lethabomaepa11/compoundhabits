export type DailyCount = { day: string; count: number };
export function dateKey(date: Date, timeZone: string) {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(date);
}
export function daySeries(daily: DailyCount[], today: string, length = 7) {
	const counts = new Map(daily.map((row) => [row.day, Number(row.count)]));
	const end = new Date(`${today}T12:00:00Z`);
	return Array.from({ length }, (_, index) => {
		const date = new Date(end);
		date.setUTCDate(end.getUTCDate() - length + 1 + index);
		const day = date.toISOString().slice(0, 10);
		return {
			day,
			count: counts.get(day) || 0,
			label: new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' }).format(date)
		};
	});
}
export function habitTone(name: string) {
	let hash = 0;
	for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
	return ['sage', 'clay', 'lavender', 'gold'][Math.abs(hash) % 4];
}
export function readableDate(date: string) {
	return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
		new Date(`${date}T12:00:00Z`)
	);
}
