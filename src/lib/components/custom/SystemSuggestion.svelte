<script lang="ts">
	import { createSystemSuggestionState } from '#lib/states/system-suggestion.state.svelte.js';
	let { systems }: { systems: { id: string; name: string }[] } = $props();
	const state = createSystemSuggestionState(() => ({ systems }));
</script>

{#if state.candidates.length}
	<label class="form-field"
		>Suggested system <input bind:value={state.name} maxlength="120" /></label
	>
	{#each state.candidates as habit (habit.id)}
		<label class="system-row">
			<input type="checkbox" value={habit.id} bind:group={state.selected} />
			<span
				>{habit.name} · {systems.find((system) => system.id === habit.current)?.name ||
					'Ungrouped'}<br />{habit.reason}</span
			>
		</label>
	{/each}
	<button
		class="btn small"
		disabled={state.busy || !state.selected.length || !state.name.trim()}
		onclick={() => state.request('confirm')}>Create and move {state.selected.length} habits</button
	>
	<button class="btn secondary small" disabled={state.busy} onclick={() => (state.candidates = [])}
		>Dismiss</button
	>
{:else}
	<button class="btn secondary small" disabled={state.busy} onclick={() => state.request('suggest')}
		>Suggest a system with AI</button
	>
{/if}
<p role="status">{state.message}</p>
