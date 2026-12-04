import { invalidate } from '$app/navigation';

export function createSystemSuggestionState(
	props: () => { systems: { id: string; name: string }[] }
) {
	const model = $state({
		candidates: [] as Candidate[],
		selected: [] as string[],
		name: '',
		busy: false,
		message: ''
	});

	type Candidate = { id: string; name: string; reason: string; current: string | null };

	async function request(action: 'suggest' | 'confirm') {
		if (model.busy) return;
		model.busy = true;
		model.message = '';
		try {
			const body =
				action === 'suggest'
					? { action }
					: {
							action,
							name: model.name,
							habits: model.candidates
								.filter((habit) => model.selected.includes(habit.id))
								.map(({ id, current }) => ({ id, current }))
						};
			const response = await fetch('/api/system-suggestion', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not update the system.');
			if (action === 'confirm') {
				model.candidates = [];
				model.message = 'System created.';
				await invalidate('app:habits');
			} else if (result.suggestion) {
				model.name = result.suggestion.name;
				model.candidates = result.suggestion.habits;
				model.selected = model.candidates.map((habit) => habit.id);
			} else {
				model.message = 'No related habits found.';
			}
		} catch (cause) {
			model.message = cause instanceof Error ? cause.message : 'Could not update the system.';
		} finally {
			model.busy = false;
		}
	}
	return {
		request,
		get candidates() {
			return model.candidates;
		},
		set candidates(value: typeof model.candidates) {
			model.candidates = value;
		},
		get selected() {
			return model.selected;
		},
		set selected(value: typeof model.selected) {
			model.selected = value;
		},
		get name() {
			return model.name;
		},
		set name(value: typeof model.name) {
			model.name = value;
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
		}
	};
}
