import { createPushReminderSettings } from './push-reminder-settings.svelte.js';
import { invalidate } from '$app/navigation';
import type { HabitReminder } from '#lib/server/modules/habits/infrastructure/postgres-reminders.js';

export function createReminderSettingsState(
	props: () => { reminder: HabitReminder | undefined; habitId: string }
) {
	const model = $state({ busy: false, message: '' });

	const reminder = $derived(props().reminder);
	const habitId = $derived(props().habitId);
	let time = $derived(reminder?.time ?? '08:00');

	let weekdays = $derived(reminder?.weekdays ?? [1, 2, 3, 4, 5]);

	const { notifications } = createPushReminderSettings(model);

	async function update(action: string) {
		if (model.busy) return;
		model.busy = true;
		model.message = '';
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
			model.message = action === 'disable' ? 'Reminder disabled.' : 'Reminder saved.';
		} catch (cause) {
			model.message = cause instanceof Error ? cause.message : 'Could not save the reminder.';
		} finally {
			model.busy = false;
		}
	}
	return {
		notifications,
		update,
		get time() {
			return time;
		},
		set time(value: typeof time) {
			time = value;
		},
		get weekdays() {
			return weekdays;
		},
		set weekdays(value: typeof weekdays) {
			weekdays = value;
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
