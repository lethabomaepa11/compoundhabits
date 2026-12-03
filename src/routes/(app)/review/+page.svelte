<script lang="ts">
	let { data, form } = $props();
	const prompts = {
		week: 'What made it easier to show up?',
		month: 'What would you keep or adjust?',
		year: 'Which habit do you want to carry forward?'
	};
</script>

<svelte:head><title>Review · CompoundHabits</title></svelte:head>
<main class="release-page">
	<h1 class="serif">Review</h1>
	<nav class="filter-tabs" aria-label="Review frequency">
		{#each ['week', 'month', 'year'] as frequency}
			<a
				class="btn secondary small"
				href={'/review?period=' + frequency}
				aria-current={data.frequency === frequency ? 'page' : undefined}>{frequency}</a
			>
		{/each}
	</nav>
	{#key data.frequency}
		<section class="panel">
			<h2>Previous {data.frequency} · from {data.period.start}</h2>
			{#if data.metrics.entries}
				<p>{data.metrics.entries} completions across {data.metrics.days} active days.</p>
				{#if data.frequency === 'year'}<p>{data.metrics.months} active months.</p>{/if}
			{:else}
				<p>No entries recorded.</p>
			{/if}
			<form method="POST">
				<input type="hidden" name="frequency" value={data.frequency} />
				<input type="hidden" name="period" value={data.period.start} />
				<label class="form-field"
					>{prompts[data.frequency]}
					<textarea name="notes" maxlength="4000" rows="4" value={data.saved?.notes || ''}
					></textarea>
				</label>
				<button class="btn small">Save reflection</button>
				{#if form?.message}<p role="status">{form.message}</p>{/if}
			</form>
		</section>
	{/key}
	{#if data.history.length}
		<section class="panel">
			<h2>Past reflections</h2>
			{#each data.history as reflection (reflection.frequency + reflection.period_start)}
				<details>
					<summary>{reflection.frequency} · {reflection.period_start}</summary>
					<p>{reflection.notes || 'Reflection saved.'}</p>
				</details>
			{/each}
		</section>
	{/if}
</main>
