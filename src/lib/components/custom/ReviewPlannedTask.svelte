<script lang="ts">
	let { id, text, onSaved }: { id: string; text: string; onSaved: () => void } = $props();
	let open = $state(false);
	let title = $state('');
	let dueOn = $state('');
	let dueTime = $state('');
	let busy = $state(false);
	let message = $state('');

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (busy) return;
		busy = true;
		message = '';
		try {
			const response = await fetch('/api/planner', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id, title, dueOn, dueTime })
			});
			if (!response.ok) throw new Error('Could not add this task. Check the date and try again.');
			onSaved();
		} catch (error) {
			message = error instanceof Error ? error.message : 'Could not add this task.';
		} finally {
			busy = false;
		}
	}
</script>

{#if open}
	<form class="plan-review" onsubmit={save}>
		<label class="form-field">Task <input bind:value={title} required maxlength="500" /></label>
		<label class="form-field">Due date <input type="date" bind:value={dueOn} required /></label>
		<label class="form-field">Time (optional) <input type="time" bind:value={dueTime} /></label>
		<div>
			<button
				type="button"
				class="btn secondary small"
				disabled={busy}
				onclick={() => (open = false)}>Back</button
			>
			<button class="btn small" disabled={busy} type="submit">Add to planner</button>
		</div>
		{#if message}<p role="alert">{message}</p>{/if}
	</form>
{:else}
	<button
		type="button"
		class="btn secondary small"
		onclick={() => {
			title ||= text;
			open = true;
		}}>Review plan</button
	>
{/if}

<style>
	.plan-review {
		flex: 1 1 15rem;
	}
</style>
