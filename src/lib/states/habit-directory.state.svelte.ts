import type { PageData } from '../../routes/(app)/habits/$types';

export function createHabitDirectoryState(props: () => { data: PageData }) {
	const model = $state({ search: '' });

	const data = $derived(props().data);

	const habits = $derived(
		data.habits.filter((habit) =>
			`${habit.name} ${habit.description}`.toLowerCase().includes(model.search.toLowerCase())
		)
	);
	return {
		get search() {
			return model.search;
		},
		set search(value: typeof model.search) {
			model.search = value;
		},
		get habits() {
			return habits;
		}
	};
}
