export function createPushReminderSettings(shared?: { busy: boolean; message: string }) {
	const local = $state({ busy: false, message: '' });
	const model = shared ?? local;
	async function notifications(enable: boolean) {
		if (model.busy) return;
		model.busy = true;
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
				model.message = 'Push reminders turned off on this device.';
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
			model.message = 'Push reminders enabled on this device.';
		} catch (cause) {
			model.message = cause instanceof Error ? cause.message : 'Could not update notifications.';
		} finally {
			model.busy = false;
		}
	}

	return { model, notifications };
}
