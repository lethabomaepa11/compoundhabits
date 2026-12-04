import { invalidate } from '$app/navigation';
import { page } from '$app/state';
import { onMount } from 'svelte';

export function createBillingState() {
	const model = $state({ busy: false, message: '' });

	async function verify(reference: string) {
		if (model.busy) return;
		model.busy = true;
		model.message = '';
		try {
			const response = await fetch('/api/billing/verify', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ reference })
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Please try again shortly.');
			model.message = 'Payment verified. Your Pro allowance is ready.';
			await invalidate('app:billing');
		} catch (error) {
			model.message = error instanceof Error ? error.message : 'Could not connect.';
		} finally {
			model.busy = false;
		}
	}

	const reference = $derived(page.url.searchParams.get('reference'));

	onMount(() => {
		if (reference) void verify(reference);
	});
	return {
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
