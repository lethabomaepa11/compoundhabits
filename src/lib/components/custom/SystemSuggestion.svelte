<script lang="ts">
	import { invalidate } from '$app/navigation';
	let { systems }: { systems: { id: string; name: string }[] } = $props();
	type Candidate = { id: string; name: string; reason: string; current: string | null };
	let candidates = $state<Candidate[]>([]);
	let selected = $state<string[]>([]);
	let name = $state('');
	let busy = $state(false);
	let message = $state('');
	async function request(action: 'suggest' | 'confirm') {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const body =
				action === 'suggest'
					? { action }
					: {
							action,
							name,
							habits: candidates
								.filter((habit) => selected.includes(habit.id))
								.map(({ id, current }) => ({ id, current }))
						};
			const response = await fetch('/api/system-suggestion', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not update the system.');
			if (action === 'confirm') {
				candidates = [];
				message = 'System created.';
				await invalidate('app:habits');
			} else if (result.suggestion) {
				name = result.suggestion.name;
				candidates = result.suggestion.habits;
				selected = candidates.map((habit) => habit.id);
			} else {
				message = 'No related habits found.';
			}
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Could not update the system.';
		} finally {
			busy = false;
		}
	}
</script>

{#if candidates.length}
	<label class="form-field">Suggested system <input bind:value={name} maxlength="120" /></label>
	{#each candidates as habit (habit.id)}
		<label class="system-row">
			<input type="checkbox" value={habit.id} bind:group={selected} />
			<span
				>{habit.name} · {systems.find((system) => system.id === habit.current)?.name ||
					'Ungrouped'}<br />{habit.reason}</span
			>
		</label>
	{/each}
	<button
		class="btn small"
		disabled={busy || !selected.length || !name.trim()}
		onclick={() => request('confirm')}>Create and move {selected.length} habits</button
	>
	<button class="btn secondary small" disabled={busy} onclick={() => (candidates = [])}
		>Dismiss</button
	>
{:else}
	<button class="btn secondary small" disabled={busy} onclick={() => request('suggest')}
		>Suggest a system with AI</button
	>
{/if}
<p role="status">{message}</p>
