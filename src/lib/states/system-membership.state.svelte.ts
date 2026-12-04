import type { PageData } from '../../routes/(app)/systems/[systemId]/$types';
import { invalidate } from '$app/navigation';

export function createMembershipState(props: () => { data: PageData }) {
	const model = $state({
		editing: false,
		selected: [] as string[],
		destination: 'current',
		search: '',
		busy: false,
		message: ''
	});

	const data = $derived(props().data);
	const habits = $derived(data.habits.filter((habit) => habit.system_id === data.system.id));

	const choices = $derived(
		data.habits.filter(
			(habit) =>
				(model.destination === 'current'
					? habit.system_id !== data.system.id
					: habit.system_id === data.system.id) &&
				habit.name.toLowerCase().includes(model.search.toLowerCase())
		)
	);

	const selectedHabits = $derived(data.habits.filter((habit) => model.selected.includes(habit.id)));

	async function saveMembership(event: SubmitEvent) {
		event.preventDefault();
		if (model.busy || !selectedHabits.length) return;
		model.busy = true;
		model.message = '';
		try {
			const response = await fetch('/api/system-membership', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					destination: model.destination === 'current' ? data.system.id : model.destination || null,
					habits: selectedHabits.map((habit) => ({ id: habit.id, current: habit.system_id }))
				})
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not move habits.');
			model.selected = [];
			await invalidate('app:habits');
			model.message = 'Membership updated.';
		} catch (cause) {
			model.message = cause instanceof Error ? cause.message : 'Could not move habits.';
		} finally {
			model.busy = false;
		}
	}
	return {
		saveMembership,
		get habits() {
			return habits;
		},
		get editing() {
			return model.editing;
		},
		set editing(value: typeof model.editing) {
			model.editing = value;
		},
		get selected() {
			return model.selected;
		},
		set selected(value: typeof model.selected) {
			model.selected = value;
		},
		get destination() {
			return model.destination;
		},
		set destination(value: typeof model.destination) {
			model.destination = value;
		},
		get search() {
			return model.search;
		},
		set search(value: typeof model.search) {
			model.search = value;
		},
		get busy() {
			return model.busy;
		},
		set busy(value: typeof model.busy) {
			model.busy = value;
		},
		get message() {
			return model.message;
		},
		set message(value: typeof model.message) {
			model.message = value;
		},
		get choices() {
			return choices;
		},
		get selectedHabits() {
			return selectedHabits;
		}
	};
}
