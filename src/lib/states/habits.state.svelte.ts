import { invalidate } from '$app/navigation';
import { dateKey } from '#lib/progress.js';

export type ManualTrackingProps = {
	habits: { id: string; name: string; aliases?: string[] }[];
	fixedHabit?: string;
	ai?: boolean;
	reminders?: { habit_id: string; scheduled_on: string; due: boolean }[];
	targets?: {
		habit_id: string;
		frequency: string;
		occurrences: number;
		completed: number;
		streak: number;
		points: number;
	}[];
};

export function createHabitsState(props: () => ManualTrackingProps) {
	const habits = $derived(props().habits);
	const fixedHabit = $derived(props().fixedHabit);
	const targets = $derived(props().targets ?? []);
	const reminders = $derived(props().reminders ?? []);
	let selection = $state('');
	let search = $state('');
	const matching = $derived(
		habits.filter((item) =>
			[item.name, ...(item.aliases ?? [])].some((value) =>
				value.toLowerCase().includes(search.trim().toLowerCase())
			)
		)
	);
	function matchHabit(value: string) {
		search = value;
		const key = value.trim().toLowerCase();
		const exact = habits.filter((item) =>
			[item.name, ...(item.aliases ?? [])].some((name) => name.toLowerCase() === key)
		);
		selection = exact.length === 1 ? exact[0].id : '';
		if (key && exact.length === 0) name = value;
	}
	const habitId = $derived(fixedHabit || selection);
	let name = $state('');
	let note = $state('');
	let occurrences = $state(3);
	let frequency = $state<'week' | 'month'>('week');
	let date = $state('');
	let busy = $state(false);
	let error = $state('');
	let saved = $state('');
	let requestId = $state('');
	let completionKey = $state('');
	let smallerAction = $state('');
	const currentTarget = $derived(targets.find((target) => target.habit_id === fixedHabit));
	let nextTarget = $derived(
		(currentTarget?.occurrences ?? 1) +
			Math.max(1, Math.round((currentTarget?.occurrences ?? 1) * 0.2))
	);
	let targetMessage = $state('');

	async function saveNextTarget() {
		if (!currentTarget || busy) return;
		busy = true;
		targetMessage = '';
		try {
			const response = await fetch('/api/tracking', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'next-target',
					habitId: fixedHabit,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
					target: { occurrences: nextTarget, frequency: currentTarget.frequency }
				})
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message ?? 'Could not update the target.');
			targetMessage = 'New target saved for next ' + currentTarget.frequency + '.';
		} catch (cause) {
			targetMessage = cause instanceof Error ? cause.message : 'Could not update the target.';
		} finally {
			busy = false;
		}
	}

	async function coach() {
		if (busy) return;
		busy = true;
		error = '';
		try {
			const response = await fetch('/api/habit-coaching', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ goal: name })
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not suggest an action.');
			name = result.action;
			smallerAction = result.smallerAction;
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Could not suggest an action.';
		} finally {
			busy = false;
		}
	}
	async function updateReminder(action: 'skip' | 'snooze', habitId: string, date: string) {
		if (busy) return;
		busy = true;
		error = '';
		try {
			const response = await fetch('/api/reminders', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action, habitId, date })
			});
			if (!response.ok) throw new Error('Could not update this reminder.');
			await invalidate('app:habits');
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Could not update this reminder.';
		} finally {
			busy = false;
		}
	}

	async function send(
		action: 'create' | 'record' | 'undo' | 'set-target',
		quickId?: string,
		reminderDate?: string
	) {
		if (busy) return;
		busy = true;
		error = '';
		const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const today = dateKey(new Date(), timeZone);
		const habit =
			action === 'create' || !(quickId || habitId)
				? { name, target: { occurrences, frequency } }
				: { id: quickId || habitId };
		const draft = {
			date: reminderDate || (quickId ? today : date || today),
			habit,
			note: quickId ? '' : note,
			reminder: !!reminderDate
		};
		const key = JSON.stringify(draft);
		if (key !== completionKey || !requestId) {
			completionKey = key;
			requestId = crypto.randomUUID();
		}
		const payload =
			action === 'undo'
				? { action, id: saved }
				: action === 'set-target'
					? { action, habitId, timeZone, target: { occurrences, frequency } }
					: action === 'create'
						? { action, timeZone, habit }
						: { action, timeZone, requestId, ...draft };
		try {
			const response = await fetch('/api/tracking', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not save. Try again.');
			if (action === 'record') {
				saved = result.id;
				requestId = '';
			}
			if (action === 'undo') saved = '';
			if (action === 'create') selection = result.id;
			await invalidate('app:habits');
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Could not save. Try again.';
		} finally {
			busy = false;
		}
	}

	const rows = $derived(
		habits
			.filter((habit) => !fixedHabit || habit.id === fixedHabit)
			.map((habit) => {
				const target = targets.find((item) => item.habit_id === habit.id);
				const due = reminders.find(
					(item) =>
						item.habit_id === habit.id &&
						item.due &&
						(!target || target.completed < target.occurrences)
				);
				return { habit, target, due, label: 'Record ' + habit.name + ' as done today' };
			})
	);
	function useSmallerAction() {
		name = smallerAction;
		smallerAction = '';
	}
	function submit(event: SubmitEvent) {
		event.preventDefault();
		void send('record');
	}
	function addAnother() {
		saved = '';
	}
	return {
		matchHabit,
		saveNextTarget,
		coach,
		updateReminder,
		send,
		useSmallerAction,
		submit,
		addAnother,
		get selection() {
			return selection;
		},
		set selection(value: typeof selection) {
			selection = value;
		},
		get name() {
			return name;
		},
		set name(value: typeof name) {
			name = value;
		},
		get note() {
			return note;
		},
		set note(value: typeof note) {
			note = value;
		},
		get occurrences() {
			return occurrences;
		},
		set occurrences(value: typeof occurrences) {
			occurrences = value;
		},
		get frequency() {
			return frequency;
		},
		set frequency(value: typeof frequency) {
			frequency = value;
		},
		get date() {
			return date;
		},
		set date(value: typeof date) {
			date = value;
		},
		get nextTarget() {
			return nextTarget;
		},
		set nextTarget(value: typeof nextTarget) {
			nextTarget = value;
		},
		get search() {
			return search;
		},
		get matching() {
			return matching;
		},
		get habitId() {
			return habitId;
		},
		get busy() {
			return busy;
		},
		get error() {
			return error;
		},
		get saved() {
			return saved;
		},
		get smallerAction() {
			return smallerAction;
		},
		get currentTarget() {
			return currentTarget;
		},
		get targetMessage() {
			return targetMessage;
		},
		get rows() {
			return rows;
		},
		get fixedHabit() {
			return fixedHabit;
		},
		get ai() {
			return props().ai;
		},
		get canCoach() {
			return !busy && name.trim().length >= 4;
		},
		get canCreate() {
			return !busy && !!name.trim() && !!occurrences;
		},
		get canRecord() {
			return !busy && !saved;
		}
	};
}
