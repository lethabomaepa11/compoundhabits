<script lang="ts">
	import SaveCelebration from './SaveCelebration.svelte';
	import {
		createManualEntryState,
		type ManualTrackingProps
	} from '#lib/states/manual-entry.state.svelte.js';
	let props: ManualTrackingProps = $props();
	const state = createManualEntryState(() => props);
</script>

<section id="manual-tracking" class="panel" aria-label="Manual tracking">
	<h2 class="serif">Log a completion</h2>
	{#each state.rows as { habit, target, due, label } (habit.id)}
		<div class="system-row">
			<span
				>{habit.name}{#if target}
					· {target.completed} of {target.occurrences} this {target.frequency}{#if target.streak > 1}
						· {target.streak} {target.frequency}s running{/if}{/if}</span
			>
			<button
				class="btn secondary small"
				disabled={!state.canRecord}
				aria-label={label}
				onclick={() => state.send('record', habit.id, due?.scheduled_on)}>Done</button
			>
			{#if due}
				<button
					class="btn secondary small"
					disabled={state.feedback.busy}
					onclick={() => state.updateReminder('snooze', habit.id, due.scheduled_on)}>Snooze</button
				>
				<button
					class="btn secondary small"
					disabled={state.feedback.busy}
					onclick={() => state.updateReminder('skip', habit.id, due.scheduled_on)}>Skip</button
				>
			{/if}
		</div>
	{/each}
	{#if !state.fixedHabit && state.lastPage > 0}
		<nav aria-label="Habit pages">
			<button class="text-link" disabled={!state.currentPage} onclick={() => state.turnPage(-1)}
				>Previous</button
			>
			<span>Page {state.currentPage + 1} of {state.lastPage + 1}</span>
			<button
				class="text-link"
				disabled={state.currentPage === state.lastPage}
				onclick={() => state.turnPage(1)}>Next</button
			>
		</nav>
	{/if}
	{#if state.fixedHabit && !state.currentTarget}
		<label class="form-field"
			>Target occurrences <input
				type="number"
				min="1"
				bind:value={state.draft.occurrences}
			/></label
		>
		<label class="form-field"
			>Period
			<select bind:value={state.draft.frequency}
				><option value="week">Per week</option><option value="month">Per month</option></select
			>
		</label>
		<button
			class="btn secondary small"
			disabled={state.feedback.busy || !state.draft.occurrences}
			onclick={() => state.send('set-target')}>Set target</button
		>
	{/if}
	{#if state.currentTarget}
		<p>{state.currentTarget.points} reward points</p>
		<details>
			<summary>Adjust next target</summary>
			<label class="form-field"
				>Occurrences <input type="number" min="1" bind:value={state.nextTarget} /></label
			>
			<label class="form-field"
				>Period<select bind:value={state.nextFrequency}
					><option value="week">Per week</option><option value="month">Per month</option></select
				></label
			>
			<button
				class="btn secondary small"
				disabled={state.feedback.busy || !state.nextTarget}
				onclick={state.saveNextTarget}>Save next target</button
			>
			<p role="status">{state.feedback.targetMessage}</p>
		</details>
	{/if}
	<details open={(!state.matching.length && !state.fixedHabit) || !!state.draft.note}>
		<summary>Add details or create a habit</summary>
		<form onsubmit={state.submit}>
			{#if !state.fixedHabit}
				<label class="form-field"
					>Find a habit
					<input
						value={state.draft.search}
						oninput={(event) => state.matchHabit(event.currentTarget.value)}
						maxlength="120"
					/>
				</label>
				<label class="form-field"
					>Habit
					<select bind:value={state.draft.selection}>
						<option value="">New habit</option>
						{#each state.matching as habit (habit.id)}
							<option value={habit.id}>{habit.name}</option>
						{/each}
					</select>
				</label>
			{/if}{#if !state.habitId}
				<label class="form-field"
					>Habit name <input required bind:value={state.draft.name} maxlength="120" /></label
				>
				{#if state.ai}
					<button
						class="btn secondary small"
						type="button"
						disabled={!state.canCoach}
						onclick={state.coach}>Suggest a small action with AI</button
					>
					{#if state.feedback.smallerAction}<button
							class="btn secondary small"
							type="button"
							onclick={state.useSmallerAction}
							>Use smaller step · {state.feedback.smallerAction}</button
						>{/if}
				{/if}
				<label class="form-field"
					>How many times? <input
						type="number"
						min="1"
						required
						bind:value={state.draft.occurrences}
					/></label
				>
				<label class="form-field"
					>Period
					<select bind:value={state.draft.frequency}
						><option value="week">Per week</option><option value="month">Per month</option></select
					>
				</label>
				<button
					class="btn secondary small"
					type="button"
					disabled={!state.canCreate}
					onclick={() => state.send('create')}>Create habit</button
				>
			{/if}
			<label class="form-field"
				>Note (optional) <input bind:value={state.draft.note} maxlength="2000" /></label
			>
			<label class="form-field"
				>Date (defaults to today) <input type="date" bind:value={state.draft.date} /></label
			>
			<button class="btn small" disabled={!state.canRecord}>Save completion</button>
		</form>
	</details>
	{#if state.feedback.saved}
		<SaveCelebration habit={state.feedback.createdHabit}>
			{state.feedback.createdHabit ? 'Habit and first completion saved.' : 'Completion saved.'}
			<time datetime={state.feedback.savedDate}>{state.feedback.savedDate}</time>
		</SaveCelebration>
		<button
			class="btn secondary small"
			disabled={state.feedback.busy}
			onclick={() => state.send('undo')}>Undo</button
		>
		<button class="btn secondary small" disabled={state.feedback.busy} onclick={state.addAnother}
			>Add another</button
		>
	{:else if state.feedback.createdHabit}
		<SaveCelebration habit>Habit created.</SaveCelebration>
	{/if}
	{#if state.feedback.error}<p role="alert">{state.feedback.error}</p>{/if}
</section>
