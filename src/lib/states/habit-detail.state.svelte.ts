import type { PageData } from '../../routes/(app)/habit/[slug]/$types';

export function createHabitDetailState(props: () => { data: PageData }) {
	const data = $derived(props().data);
	const summary = $derived(data.habits.find((habit) => habit.id === data.habit.id));
	const needsReflection = $derived(
		data.activities.length >= 3 &&
			data.activities.slice(0, 3).every((entry) => entry.outcome === 'missed')
	);
	return {
		get needsReflection() {
			return needsReflection;
		},
		get summary() {
			return summary;
		}
	};
}
