<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authClient } from '#lib/auth-client.js';

	let { channel, link = false }: { channel: 'sms' | 'whatsapp'; link?: boolean } = $props();
	let phone = $state('');
	let code = $state('');
	let sent = $state(false);
	let busy = $state(false);
	let message = $state('');
	const delivery = $derived(channel === 'whatsapp' ? 'WhatsApp' : 'SMS');

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		message = '';
		try {
			const phoneNumber = phone.trim();
			if (sent) {
				const result = await authClient.phoneNumber.verify({
					phoneNumber,
					code,
					updatePhoneNumber: link,
					disableSession: link
				});
				if (result.error) throw new Error(result.error.message || 'Could not verify that code.');
				if (!link) await goto(resolve('/(app)'), { refreshAll: true });
				else {
					sent = false;
					code = '';
					message = 'Phone linked to this account.';
				}
			} else {
				const result = await authClient.phoneNumber.sendOtp({ phoneNumber });
				if (result.error) throw new Error(result.error.message || 'Could not send a code.');
				sent = true;
			}
		} catch (error) {
			message = error instanceof Error ? error.message : 'Could not verify your phone.';
		} finally {
			busy = false;
		}
	}
</script>

<details>
	<summary>{link ? 'Link a phone for sign-in' : 'Sign in with a phone code'}</summary>
	{#if !link}<p>Use the number you linked in Settings.</p>{/if}
	<form method="POST" onsubmit={submit} aria-busy={busy}>
		{#if sent}
			<p role="status">Enter the {delivery} code sent to {phone}.</p>
			<label class="form-field"
				>Phone code <input
					bind:value={code}
					inputmode="numeric"
					autocomplete="one-time-code"
					pattern={'[0-9]{4,10}'}
					required
					disabled={busy}
				/></label
			>
			<button type="submit" class="btn" disabled={busy}>Verify phone code</button>
			<button
				type="button"
				class="text-link"
				disabled={busy}
				onclick={() => {
					sent = false;
					code = '';
				}}>Change number</button
			>
		{:else}
			<label class="form-field"
				>Phone number with country code <input
					bind:value={phone}
					type="tel"
					autocomplete="tel"
					placeholder="+27…"
					required
					disabled={busy}
				/></label
			>
			<button type="submit" class="btn secondary" disabled={busy}>Send {delivery} code</button>
		{/if}
	</form>
	{#if message}<p role="status">{message}</p>{/if}
</details>
