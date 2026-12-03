<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { dateKey } from '#lib/progress.js';
	let {
		habits,
		fixedHabit,
		targets = [],
		ai = false,
		reminders = []
	}: {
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
	} = $props();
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
</script>

<section id="manual-tracking" class="panel" aria-label="Manual tracking">
	<h2 class="serif">Log a completion</h2>
	{#each habits.filter((habit) => !fixedHabit || habit.id === fixedHabit) as habit (habit.id)}
		{@const target = targets.find((item) => item.habit_id === habit.id)}
		{@const due = reminders.find(
			(item) =>
				item.habit_id === habit.id && item.due && (!target || target.completed < target.occurrences)
		)}
		<div class="system-row">
			<span
				>{habit.name}{#if target}
					· {target.completed} of {target.occurrences} this {target.frequency}{#if target.streak > 1}
						· {target.streak} {target.frequency}s running{/if}{/if}</span
			>
			<button
				class="btn secondary small"
				disabled={busy || !!saved}
				aria-label={'Record ' + habit.name + ' as done today'}
				onclick={() => send('record', habit.id, due?.scheduled_on)}>Done</button
			>
			{#if due}
				<button
					class="btn secondary small"
					disabled={busy}
					onclick={() => updateReminder('snooze', habit.id, due.scheduled_on)}>Snooze</button
				>
				<button
					class="btn secondary small"
					disabled={busy}
					onclick={() => updateReminder('skip', habit.id, due.scheduled_on)}>Skip</button
				>
			{/if}
		</div>
	{/each}
	{#if fixedHabit && !targets.some((target) => target.habit_id === fixedHabit)}
		<label class="form-field"
			>Target occurrences <input type="number" min="1" bind:value={occurrences} /></label
		>
		<label class="form-field"
			>Period
			<select bind:value={frequency}
				><option value="week">Per week</option><option value="month">Per month</option></select
			>
		</label>
		<button
			class="btn secondary small"
			disabled={busy || !occurrences}
			onclick={() => send('set-target')}>Set target</button
		>
	{/if}
	{#if currentTarget}
		<p>{currentTarget.points} reward points</p>
		<details>
			<summary>Adjust next {currentTarget.frequency}'s target</summary>
			<label class="form-field"
				>Occurrences <input type="number" min="1" bind:value={nextTarget} /></label
			>
			<button class="btn secondary small" disabled={busy || !nextTarget} onclick={saveNextTarget}
				>Save next target</button
			>
			<p role="status">{targetMessage}</p>
		</details>
	{/if}
	<form
		onsubmit={(event) => {
			event.preventDefault();
			void send('record');
		}}
	>
		{#if !fixedHabit}
			<label class="form-field"
				>Find a habit
				<input
					value={search}
					oninput={(event) => matchHabit(event.currentTarget.value)}
					maxlength="120"
				/>
			</label>
			<label class="form-field"
				>Habit
				<select bind:value={selection}>
					<option value="">New habit</option>
					{#each matching as habit (habit.id)}
						<option value={habit.id}>{habit.name}</option>
					{/each}
				</select>
			</label>
		{/if}{#if !habitId}
			<label class="form-field"
				>Habit name <input required bind:value={name} maxlength="120" /></label
			>
			{#if ai}
				<button
					class="btn secondary small"
					type="button"
					disabled={busy || name.trim().length < 4}
					onclick={coach}>Suggest a small action with AI</button
				>
				{#if smallerAction}<button
						class="btn secondary small"
						type="button"
						onclick={() => {
							name = smallerAction;
							smallerAction = '';
						}}>Use smaller step · {smallerAction}</button
					>{/if}
			{/if}
			<label class="form-field"
				>How many times? <input type="number" min="1" required bind:value={occurrences} /></label
			>
			<label class="form-field"
				>Period
				<select bind:value={frequency}
					><option value="week">Per week</option><option value="month">Per month</option></select
				>
			</label>
			<button
				class="btn secondary small"
				type="button"
				disabled={busy || !name.trim() || !occurrences}
				onclick={() => send('create')}>Create habit</button
			>
		{/if}
		<label class="form-field">Note (optional) <input bind:value={note} maxlength="2000" /></label>
		<label class="form-field"
			>Date (defaults to today) <input type="date" bind:value={date} /></label
		>
		<button class="btn small" disabled={busy || !!saved}>Save completion</button>
	</form>
	{#if saved}
		<p role="status">Completion saved.</p>
		<button class="btn secondary small" disabled={busy} onclick={() => send('undo')}>Undo</button>
		<button class="btn secondary small" disabled={busy} onclick={() => (saved = '')}
			>Add another</button
		>
	{/if}
	{#if error}<p role="alert">{error}</p>{/if}
</section>
