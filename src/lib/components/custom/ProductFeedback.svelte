<script lang="ts">
	import { onMount } from 'svelte';
	import { feedbackReasons, type ProductFeedback } from '#lib/types/product-insights.js';

	let { context, reviewId }: { context: ProductFeedback['context']; reviewId?: string } = $props();
	let id = $state('');
	let rating = $state<ProductFeedback['rating'] | ''>('');
	let reason = $state<ProductFeedback['reason']>();
	let note = $state('');
	let busy = $state(false);
	let sent = $state(false);
	let error = $state('');

	onMount(() => {
		if (context === 'review')
			void fetch('/api/product-insights', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: 'review_shown' }),
				keepalive: true
			}).catch(() => {});
	});

	async function send(value: ProductFeedback['rating']) {
		if (busy || sent) return;
		busy = true;
		error = '';
		id ||= reviewId || crypto.randomUUID();
		try {
			const response = await fetch('/api/product-insights', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					action: 'feedback',
					id,
					context,
					rating: value,
					...(value !== 'yes' ? { reason, note: note.trim() } : {})
				})
			});
			if (!response.ok) throw new Error();
			sent = true;
		} catch {
			error = 'Could not send feedback. Try again when you’re connected.';
		} finally {
			busy = false;
		}
	}
</script>

{#snippet feedbackForm()}
	<form
		method="POST"
		onsubmit={(event) => {
			event.preventDefault();
			if (context === 'review' && rating && reason) void send(rating);
			else if (context !== 'review' && note.trim()) void send('report');
		}}
	>
		{#if context === 'review'}
			<label class="form-field"
				>What did we miss?
				<select required bind:value={reason} disabled={busy}>
					<option value={undefined}>Choose a reason</option>
					{#each Object.entries(feedbackReasons) as [value, label] (value)}
						<option {value}>{label}</option>
					{/each}
				</select>
			</label>
		{/if}
		<label class="form-field">
			{context === 'save_error'
				? 'What were you trying to do?'
				: context === 'review'
					? 'Anything else? (optional)'
					: 'What should we improve?'}
			<textarea
				bind:value={note}
				rows="2"
				maxlength="500"
				required={context !== 'review'}
				disabled={busy}></textarea>
		</label>
		<p class="muted">Share only what you want us to read. Your entry is kept separate.</p>
		<button
			type="submit"
			class="btn small"
			disabled={busy || (context === 'review' ? !reason : !note.trim())}>Send feedback</button
		>
	</form>
{/snippet}

<div class="product-feedback">
	{#if sent}
		<p role="status">Thanks for the feedback.</p>
	{:else if context === 'review'}
		<p>Did we understand your reflection?</p>
		<div class="feedback-options">
			<button type="button" class="btn secondary small" disabled={busy} onclick={() => send('yes')}
				>Yes</button
			>
			<button
				type="button"
				class="btn secondary small"
				disabled={busy}
				aria-pressed={rating === 'partly'}
				onclick={() => (rating = rating === 'partly' ? '' : 'partly')}>Partly</button
			>
			<button
				type="button"
				class="btn secondary small"
				disabled={busy}
				aria-pressed={rating === 'no'}
				onclick={() => (rating = rating === 'no' ? '' : 'no')}>No</button
			>
		</div>
		{#if rating}{@render feedbackForm()}{/if}
	{:else}
		<details>
			<summary>{context === 'save_error' ? 'Report this save problem' : 'Give feedback'}</summary>
			{@render feedbackForm()}
		</details>
	{/if}
	{#if error}<p role="alert">{error}</p>{/if}
</div>

<style>
	.product-feedback {
		margin-top: 1rem;
	}
	.feedback-options {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.product-feedback form {
		margin-top: 0.75rem;
	}
</style>
