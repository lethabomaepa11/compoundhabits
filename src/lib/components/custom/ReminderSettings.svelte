<script lang="ts">
	import { invalidate } from '$app/navigation';
	import type { HabitReminder } from '#lib/server/modules/habits/infrastructure/postgres-reminders.js';
	let { reminder, habitId }: { reminder?: HabitReminder; habitId: string } = $props();
	let time = $derived(reminder?.time ?? '08:00');
	let weekdays = $derived(reminder?.weekdays ?? [1,2,3,4,5]);
	let busy = $state(false);
	let message = $state('');
	async function update(action: string) {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const body = action === 'schedule'
				? { action, habitId, time, weekdays, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }
				: { action, habitId };
			const response = await fetch('/api/reminders', {
				method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message ?? 'Could not save the reminder.');
			await invalidate('app:habits');
			message = action === 'disable' ? 'Reminder disabled.' : 'Reminder saved.';
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Could not save the reminder.';
		} finally { busy = false; }
	}
</script>

<details class="panel">
	<summary>Reminder {reminder ? '· '+reminder.time : ''}</summary>
	<label class="form-field">Time <input type="time" bind:value={time} /></label>
	<fieldset>
		<legend>Days</legend>
		{#each ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] as day, i (day)}
			<label><input type="checkbox" bind:group={weekdays} value={i+1} />{day}</label>
		{/each}
	</fieldset>
	<button class="btn small" disabled={busy || !time || !weekdays.length} onclick={() => update('schedule')}>Save reminder</button>
	{#if reminder}<button class="btn secondary small" disabled={busy} onclick={() => update('disable')}>Turn off</button>{/if}
	<p role="status">{message}</p>
</details>
