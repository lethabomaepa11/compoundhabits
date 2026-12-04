import { onMount } from 'svelte';
import { invalidate } from '$app/navigation';
import { dateKey } from '#lib/progress.js';

export type ManualTrackingProps = {
	habits: { id: string; name: string; aliases?: string[] }[];
	fixedHabit?: string;
	draftOwner?: string;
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

export function createManualEntryState(props: () => ManualTrackingProps) {
	const draft = $state({
		selection: props().habits.length ? '' : '__new__',
		name: '',
		note: '',
		occurrences: 3 as number | undefined,
		frequency: 'week' as 'week' | 'month',
		date: '',
		search: ''
	});
	onMount(() => {
		const owner = props().draftOwner;
		if (!owner) return;
		try {
			const saved = JSON.parse(localStorage.getItem('compoundhabits:draft:' + owner) || 'null');
			if (typeof saved?.text === 'string' && saved.text.trim()) {
				draft.note = saved.text.slice(0, 2000);
			}
		} catch {
			// Manual entry also works when browser storage is unavailable.
		}
	});
	const feedback = $state({
		busy: false,
		error: '',
		saved: '',
		savedDate: '',
		createdHabit: false,
		smallerAction: '',
		targetMessage: ''
	});

	const pageSize = 20;
	let page = $state(0);
	const habits = $derived(props().habits);
	const fixedHabit = $derived(props().fixedHabit);
	const targets = $derived(props().targets ?? []);
	const reminders = $derived(props().reminders ?? []);
	const matching = $derived(
		habits.filter((item) =>
			[item.name, ...(item.aliases ?? [])].some((value) =>
				value.toLowerCase().includes(draft.search.trim().toLowerCase())
			)
		)
	);
	const lastPage = $derived(Math.max(0, Math.ceil(matching.length / pageSize) - 1));
	const currentPage = $derived(Math.min(page, lastPage));
	const visibleHabits = $derived(
		matching.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
	);
	function matchHabit(value: string) {
		page = 0;
		draft.search = value;
		const key = value.trim().toLowerCase();
		const exact = habits.filter((item) =>
			[item.name, ...(item.aliases ?? [])].some((name) => name.toLowerCase() === key)
		);
		draft.selection = exact.length === 1 ? exact[0].id : '';
		if (draft.selection)
			page = Math.floor(matching.findIndex((habit) => habit.id === draft.selection) / pageSize);
		draft.name = key && exact.length === 0 ? value : '';
	}
	const creatingHabit = $derived(!fixedHabit && draft.selection === '__new__');
	const habitId = $derived(fixedHabit || (creatingHabit ? '' : draft.selection));
	let requestId = $state('');
	let completionKey = $state('');
	const currentTarget = $derived(targets.find((target) => target.habit_id === fixedHabit));
	let nextFrequency = $derived(currentTarget?.frequency ?? 'week');
	let nextTarget = $derived(
		(currentTarget?.occurrences ?? 1) +
			Math.max(1, Math.round((currentTarget?.occurrences ?? 1) * 0.2))
	);

	async function saveNextTarget() {
		if (!currentTarget || feedback.busy) return;
		feedback.busy = true;
		feedback.targetMessage = '';
		try {
			const response = await fetch('/api/tracking', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'next-target',
					habitId: fixedHabit,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
					target: { occurrences: nextTarget, frequency: nextFrequency }
				})
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message ?? 'Could not update the target.');
			feedback.targetMessage =
				'Target saved. It starts after this ' + currentTarget.frequency + '.';
		} catch (cause) {
			feedback.targetMessage =
				cause instanceof Error ? cause.message : 'Could not update the target.';
		} finally {
			feedback.busy = false;
		}
	}

	async function coach() {
		if (feedback.busy) return;
		feedback.busy = true;
		feedback.error = '';
		try {
			const response = await fetch('/api/habit-coaching', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ goal: draft.name })
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not suggest an action.');
			draft.name = result.action;
			feedback.smallerAction = result.smallerAction;
		} catch (cause) {
			feedback.error = cause instanceof Error ? cause.message : 'Could not suggest an action.';
		} finally {
			feedback.busy = false;
		}
	}
	async function updateReminder(action: 'skip' | 'snooze', habitId: string, date: string) {
		if (feedback.busy) return;
		feedback.busy = true;
		feedback.error = '';
		try {
			const response = await fetch('/api/reminders', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action, habitId, date })
			});
			if (!response.ok) throw new Error('Could not update this reminder.');
			await invalidate('app:habits');
		} catch (cause) {
			feedback.error = cause instanceof Error ? cause.message : 'Could not update this reminder.';
		} finally {
			feedback.busy = false;
		}
	}

	async function send(
		action: 'create' | 'record' | 'undo' | 'set-target',
		quickId?: string,
		reminderDate?: string
	) {
		if (feedback.busy) return;
		feedback.busy = true;
		feedback.createdHabit = false;
		feedback.error = '';
		const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const today = dateKey(new Date(), timeZone);
		const habit =
			action === 'create' || !(quickId || habitId)
				? {
						name: draft.name,
						target: { occurrences: draft.occurrences, frequency: draft.frequency }
					}
				: { id: quickId || habitId };
		const completion = {
			date: reminderDate || (quickId ? today : draft.date || today),
			habit,
			note: quickId ? '' : draft.note,
			reminder: !!reminderDate
		};
		const key = JSON.stringify(completion);
		if (key !== completionKey || !requestId) {
			completionKey = key;
			requestId = crypto.randomUUID();
		}
		const payload =
			action === 'undo'
				? { action, id: feedback.saved }
				: action === 'set-target'
					? {
							action,
							habitId,
							timeZone,
							target: { occurrences: draft.occurrences, frequency: draft.frequency }
						}
					: action === 'create'
						? { action, timeZone, habit }
						: { action, timeZone, requestId, ...completion };
		try {
			const response = await fetch('/api/tracking', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not save. Try again.');
			if (action === 'record') {
				feedback.saved = result.id;
				feedback.savedDate = completion.date;
				feedback.createdHabit = !('id' in habit);
				requestId = '';
			}
			if (action === 'undo') feedback.saved = '';
			if (action === 'create') {
				draft.selection = result.id;
				feedback.createdHabit = true;
			}
			await invalidate('app:habits');
		} catch (cause) {
			feedback.error = cause instanceof Error ? cause.message : 'Could not save. Try again.';
		} finally {
			feedback.busy = false;
		}
	}

	const rows = $derived(
		(fixedHabit ? habits.filter((habit) => habit.id === fixedHabit) : visibleHabits).map(
			(habit) => {
				const target = targets.find((item) => item.habit_id === habit.id);
				const due = reminders.find(
					(item) =>
						item.habit_id === habit.id &&
						item.due &&
						(!target || target.completed < target.occurrences)
				);
				return { habit, target, due };
			}
		)
	);
	function useSmallerAction() {
		draft.name = feedback.smallerAction;
		feedback.smallerAction = '';
	}
	function submit(event: SubmitEvent) {
		event.preventDefault();
		const date = dateKey(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
		const due =
			(!draft.date || draft.date === date) && rows.find((row) => row.habit.id === habitId)?.due;
		void send('record', undefined, due ? due.scheduled_on : undefined);
	}
	function addAnother() {
		feedback.saved = '';
		feedback.createdHabit = false;
	}
	return {
		draft,
		feedback,
		matchHabit,
		saveNextTarget,
		coach,
		updateReminder,
		send,
		useSmallerAction,
		submit,
		addAnother,
		get nextFrequency() {
			return nextFrequency;
		},
		set nextFrequency(value: string) {
			nextFrequency = value;
		},
		get nextTarget() {
			return nextTarget;
		},
		set nextTarget(value: typeof nextTarget) {
			nextTarget = value;
		},
		get matching() {
			return visibleHabits;
		},
		get currentPage() {
			return currentPage;
		},
		get lastPage() {
			return lastPage;
		},
		turnPage(change: number) {
			page = Math.max(0, Math.min(lastPage, currentPage + change));
			draft.selection = '';
		},
		get creatingHabit() {
			return creatingHabit;
		},
		get habitId() {
			return habitId;
		},
		get currentTarget() {
			return currentTarget;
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
			return !feedback.busy && draft.name.trim().length >= 4;
		},
		get canCreate() {
			return !feedback.busy && !!draft.name.trim() && !!draft.occurrences;
		},
		get canRecord() {
			return !feedback.busy && !feedback.saved && (!!habitId || creatingHabit);
		}
	};
}
