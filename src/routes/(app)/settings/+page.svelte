<script lang="ts">
	import PhoneAccess from '#lib/components/custom/PhoneAccess.svelte';
	import ProductFeedback from '#lib/components/custom/ProductFeedback.svelte';
	import { createPushReminderSettings } from '#lib/states/push-reminder-settings.svelte.js';
	let { data, form } = $props();
	const push = createPushReminderSettings();
	const periods = ['Morning', 'Afternoon', 'Evening'];
</script>

<svelte:head><title>Settings · CompoundHabits</title></svelte:head>
<main class="release-page">
	<h1 class="serif">Settings</h1>
	<section class="panel" aria-labelledby="app-reminders">
		<h2 id="app-reminders">App reminders</h2>
		<p>Get a reminder to reflect at three times you choose, in your device’s local time.</p>
		<form method="POST" action="?/save">
			<label class="form-field"
				><input type="checkbox" name="enabled" checked={data.reminders.enabled} /> Send daily app reminders</label
			>
			{#each periods as period, index (period)}
				<label class="form-field"
					>{period}<input
						type="time"
						name="time"
						required
						value={data.reminders.times[index]}
					/></label
				>
			{/each}
			<button class="btn small">Save reminder times</button>
		</form>
		{#if form?.message}<p role="status">{form.message}</p>{/if}
		<button
			type="button"
			class="btn secondary small"
			disabled={push.model.busy}
			onclick={() => push.notifications(true)}>Enable notifications on this device</button
		>
		<button
			type="button"
			class="btn secondary small"
			disabled={push.model.busy}
			onclick={() => push.notifications(false)}>Disable notifications on this device</button
		>
		{#if push.model.message}<p role="status">{push.model.message}</p>{/if}
	</section>
	<section class="panel" aria-labelledby="settings-feedback">
		<h2 id="settings-feedback">Feedback</h2>
		<ProductFeedback context="settings" />
	</section>
</main>
{#if data.phoneChannel}
	<section class="panel" aria-labelledby="linked-phone">
		<h2 id="linked-phone">Phone sign-in</h2>
		<PhoneAccess channel={data.phoneChannel} link />
	</section>
{/if}
