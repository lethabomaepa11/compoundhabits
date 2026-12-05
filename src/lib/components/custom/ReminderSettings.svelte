<script lang="ts">
	import ActionDialog from './ActionDialog.svelte';
	import type { HabitReminder } from '#lib/server/modules/habits/infrastructure/postgres-reminders.js';
	import { createReminderSettingsState } from '#lib/states/reminder-settings.state.svelte.js';
	let { reminder, habitId }: { reminder?: HabitReminder; habitId: string } = $props();
	const state = createReminderSettingsState(() => ({ reminder, habitId }));
</script>

<ActionDialog title="Habit reminders">
	<label class="form-field">Time <input type="time" bind:value={state.time} /></label>
	<fieldset>
		<legend>Days</legend>
		{#each ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as day, i (day)}
			<label><input type="checkbox" bind:group={state.weekdays} value={i + 1} />{day}</label>
		{/each}
	</fieldset>
	<button
		class="btn small"
		disabled={state.busy || !state.time || !state.weekdays.length}
		onclick={() => state.update('schedule')}>Save reminder</button
	>
	{#if reminder}<button
			class="btn secondary small"
			disabled={state.busy}
			onclick={() => state.update('disable')}>Turn off</button
		>{/if}
	{#if reminder}
		<button
			class="btn secondary small"
			disabled={state.busy}
			onclick={() => state.notifications(true)}>Enable device notifications</button
		>
		<button
			class="btn secondary small"
			disabled={state.busy}
			onclick={() => state.notifications(false)}>Disable device notifications</button
		>
	{/if}
	<p role="status">{state.message}</p>
</ActionDialog>
