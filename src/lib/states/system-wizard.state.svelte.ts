import type { Habit } from '#lib/types/habits.js';

type NewHabit = {
	key: number;
	name: string;
	frequency: 'week' | 'month';
	occurrences: number | undefined;
};

export function createSystemWizard(habits: () => Habit[]) {
	const draft = $state({
		step: 1,
		name: '',
		description: '',
		systemId: '',
		selected: [] as string[],
		newHabits: [] as NewHabit[]
	});
	let nextKey = 0;
	const selected = $derived(habits().filter((habit) => draft.selected.includes(habit.id)));
	const validHabits = $derived(
		draft.newHabits.every(
			(habit) =>
				habit.name.trim() &&
				Number.isInteger(habit.occurrences) &&
				(habit.occurrences ?? 0) >= 1 &&
				(habit.occurrences ?? 0) <= 2147483647
		)
	);
	const payload = $derived(
		JSON.stringify({
			name: draft.name,
			systemId: draft.systemId || null,
			description: draft.description,
			existing: selected.map((habit) => ({ id: habit.id, current: habit.system_id })),
			newHabits: draft.newHabits.map(({ name, frequency, occurrences }) => ({
				name,
				frequency,
				occurrences
			}))
		})
	);

	return {
		draft,
		get selected() {
			return selected;
		},
		get validHabits() {
			return validHabits && selected.length <= 100;
		},
		get payload() {
			return payload;
		},
		addHabit() {
			draft.newHabits.push({ key: nextKey++, name: '', frequency: 'week', occurrences: 1 });
		},
		removeHabit(key: number) {
			draft.newHabits = draft.newHabits.filter((habit) => habit.key !== key);
		},
		skipHabits() {
			draft.selected = [];
			draft.newHabits = [];
			draft.step = 3;
		}
	};
}
