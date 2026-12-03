<script lang="ts">
	import { invalidate } from '$app/navigation';
	import type { HabitReminder } from '#lib/server/modules/habits/infrastructure/postgres-reminders.js';
	let { reminder, habitId }: { reminder?: HabitReminder; habitId: string } = $props();
	let time = $derived(reminder?.time ?? '08:00');
	let weekdays = $derived(reminder?.weekdays ?? [1, 2, 3, 4, 5]);
	let busy = $state(false);
	let message = $state('');
	async function notifications(enable: boolean) {
		if (busy) return;
		busy = true;
		try {
			if (!('serviceWorker' in navigator) || !('PushManager' in window))
				throw new Error('This browser does not support push reminders.');
			const registration = await navigator.serviceWorker.getRegistration();
			if (!registration?.active)
				throw new Error('Open the installed app to manage push reminders.');
			const current = await registration.pushManager.getSubscription();
			if (!enable) {
				if (current) {
					const response = await fetch('/api/reminder-subscription', {
						method: 'DELETE',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ endpoint: current.endpoint })
					});
					if (!response.ok) throw new Error('Could not turn off notifications.');
					await current.unsubscribe();
				}
				message = 'Push reminders turned off on this device.';
				return;
			}
			const keyResponse = await fetch('/api/reminder-subscription');
			const { publicKey } = await keyResponse.json();
			if (!publicKey)
				throw new Error('Push reminders are unavailable. Your reminders still appear in Today.');
			const subscription =
				current ??
				(await registration.pushManager.subscribe({
					userVisibleOnly: true,
					applicationServerKey: publicKey
				}));
			const { endpoint, keys } = subscription.toJSON();
			const response = await fetch('/api/reminder-subscription', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					endpoint,
					keys,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
				})
			});
			if (!response.ok) throw new Error('Could not register this device.');
			message = 'Push reminders enabled on this device.';
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Could not update notifications.';
		} finally {
			busy = false;
		}
	}
	async function update(action: string) {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const body =
				action === 'schedule'
					? {
							action,
							habitId,
							time,
							weekdays,
							timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
						}
					: { action, habitId };
			const response = await fetch('/api/reminders', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message ?? 'Could not save the reminder.');
			await invalidate('app:habits');
			message = action === 'disable' ? 'Reminder disabled.' : 'Reminder saved.';
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Could not save the reminder.';
		} finally {
			busy = false;
		}
	}
</script>

<details class="panel">
	<summary>Reminder {reminder ? '· ' + reminder.time : ''}</summary>
	<label class="form-field">Time <input type="time" bind:value={time} /></label>
	<fieldset>
		<legend>Days</legend>
		{#each ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as day, i (day)}
			<label><input type="checkbox" bind:group={weekdays} value={i + 1} />{day}</label>
		{/each}
	</fieldset>
	<button
		class="btn small"
		disabled={busy || !time || !weekdays.length}
		onclick={() => update('schedule')}>Save reminder</button
	>
	{#if reminder}<button
			class="btn secondary small"
			disabled={busy}
			onclick={() => update('disable')}>Turn off</button
		>{/if}
	{#if reminder}
		<button class="btn secondary small" disabled={busy} onclick={() => notifications(true)}
			>Enable device notifications</button
		>
		<button class="btn secondary small" disabled={busy} onclick={() => notifications(false)}
			>Disable device notifications</button
		>
	{/if}
	<p role="status">{message}</p>
</details>
