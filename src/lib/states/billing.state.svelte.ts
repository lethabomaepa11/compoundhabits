import { invalidate } from '$app/navigation';
import { page } from '$app/state';
import { onMount } from 'svelte';

export function createBillingState() {
	const model = $state({ busy: false, message: '' });

	async function updateWaitlist(join: boolean) {
		if (model.busy) return;
		model.busy = true;
		model.message = '';
		try {
			const response = await fetch('/api/billing/waitlist', {
				method: join ? 'POST' : 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				...(join ? { body: JSON.stringify({ monthlyPriceCents: 4900 }) } : {})
			});
			const result = await response.json();
			if (!response.ok)
				throw new Error(result.message || 'Could not update your waitlist preference.');
			await invalidate('app:billing');
			model.message = join
				? "You're on the Pro waitlist. No payment or subscription has been started."
				: 'You have left the Pro waitlist.';
		} catch (error) {
			model.message = error instanceof Error ? error.message : 'Please try again.';
		} finally {
			model.busy = false;
		}
	}

	async function action(kind: 'checkout' | 'manage' | 'verify', reference?: string) {
		if (model.busy) return;
		model.busy = true;
		model.message = '';
		try {
			const response = await fetch(`/api/billing/${kind}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ reference })
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Please try again shortly.');
			if (result.url) window.location.assign(result.url);
			else {
				model.message = 'Payment verified. Your Pro allowance is ready.';
				await invalidate('app:billing');
			}
		} catch (error) {
			model.message = error instanceof Error ? error.message : 'Could not connect.';
		} finally {
			model.busy = false;
		}
	}

	const reference = $derived(page.url.searchParams.get('reference'));

	onMount(() => {
		if (reference) void action('verify', reference);
	});
	return {
		updateWaitlist,
		action,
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
		},
		get reference() {
			return reference;
		}
	};
}
