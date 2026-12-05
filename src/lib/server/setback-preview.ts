import type { Habit, Proposal } from '#lib/types/habits.js';
import { localDate } from './intent.js';

const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export function previewNamedStreakSetback(
	text: string,
	timeZone: string,
	habits: Habit[],
	now = new Date()
): Proposal | undefined {
	const [entry, ...replies] = text.split(/\s*Clarification:\s*/i);
	const match =
		/\bon (Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday),?\s+breaking (?:my|the) ([^.!?\n]+?) streak[.!?]?\s*$/i.exec(
			entry
		);
	if (!match) return;
	const normalized = (name: string) => name.trim().toLowerCase();
	const reply = replies.at(-1);
	const named = (name: string) => {
		const candidates = habits.filter((habit) =>
			[habit.name, ...(habit.aliases ?? [])].some((label) => normalized(label) === normalized(name))
		);
		return candidates.length === 1 ? candidates[0] : undefined;
	};
	const habit = (reply && named(reply)) || named(match[2]);
	const date = new Date(localDate(timeZone, now) + 'T00:00:00Z');
	const weekday = weekdays.indexOf(match[1].toLowerCase());
	date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() - weekday + 7) % 7));
	return {
		type: 'activity',
		habitId: habit?.id ?? null,
		name: null,
		category: null,
		description: null,
		systemId: null,
		occurredOn: date.toISOString().slice(0, 10),
		quantity: null,
		unit: null,
		confidence: 1,
		outcome: 'missed',
		message: habit
			? 'One setback is worth tracking. What small step could make it easier next time?'
			: 'Choose the habit this setback belongs to.'
	};
}
