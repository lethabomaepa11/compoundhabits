<script lang="ts">
	import { createSetbackReflection } from '#lib/states/setback-reflection.state.svelte.js';

	let { habitName, ai }: { habitName: string; ai: boolean } = $props();
	const { state, submit } = createSetbackReflection(() => habitName);
</script>

<section class="panel" id="setback-reflection" aria-labelledby="setback-heading">
	<h2 id="setback-heading" class="serif">What got in the way?</h2>
	<p>You recorded three setbacks in a row. Try making the next step smaller.</p>
	{#if ai}
		<form onsubmit={submit}>
			<label class="form-field">
				{state.action ? 'What would make that step easier?' : 'What made this habit hard to do?'}
				<textarea bind:value={state.reply} maxlength="280" rows="3" required></textarea>
			</label>
			<button type="submit" class="btn small" disabled={state.busy || !state.reply.trim()}>
				{state.busy
					? 'Finding a smaller step…'
					: state.action
						? 'Refine the suggestion'
						: 'Suggest a way forward'}
			</button>
		</form>
		{#if state.action}
			<div role="status">
				<p><strong>Try next:</strong> {state.action}</p>
				<p><strong>Make it smaller:</strong> {state.smallerAction}</p>
			</div>
		{/if}
		{#if state.error}<p role="alert">{state.error}</p>{/if}
	{/if}
</section>
