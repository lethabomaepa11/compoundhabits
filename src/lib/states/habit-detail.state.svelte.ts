import type { PageData } from '../../routes/(app)/habit/[slug]/$types';

export function createHabitDetailState(props: () => { data: PageData }) {
	const data = $derived(props().data);
	const summary = $derived(data.habits.find((habit) => habit.id === data.habit.id));
	return {
		get summary() {
			return summary;
		}
	};
}
