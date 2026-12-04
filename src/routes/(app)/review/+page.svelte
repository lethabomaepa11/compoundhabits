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
				<p>
					{data.metrics.entries}
					{data.metrics.entries === 1 ? 'completion' : 'completions'} across {data.metrics.days} active
					{data.metrics.days === 1 ? 'day' : 'days'}.
				</p>
				{#if data.frequency === 'year'}<p>
						{data.metrics.months} active {data.metrics.months === 1 ? 'month' : 'months'}.
					</p>{/if}
			{:else}
				<p>No entries recorded.</p>
			{/if}
			<form method="POST" action={'?/save&period=' + data.frequency}>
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
			{#if data.saved?.coaching}
				<h3>Coaching recap</h3>
				<p>{data.saved.coaching.pattern}</p>
				<form method="POST" action={'?/experiment&period=' + data.frequency}>
					<input type="hidden" name="frequency" value={data.frequency} />
					<input type="hidden" name="period" value={data.period.start} />
					<label class="form-field"
						>Experiment for next time
						<textarea
							rows="2"
							name="experiment"
							maxlength="240"
							required
							value={data.saved.coaching.experiment}></textarea>
					</label>
					<button class="btn secondary small">Save experiment</button>
				</form>
			{:else if data.saved?.benefit === 'coaching'}
				<form method="POST" action={'?/coach&period=' + data.frequency}>
					<input type="hidden" name="frequency" value={data.frequency} />
					<input type="hidden" name="period" value={data.period.start} />
					<button class="btn secondary small">Generate coaching recap</button>
				</form>
			{/if}
		</section>
	{/key}
	{#if data.history.length}
		<section class="panel">
			<h2>Past reflections</h2>
			{#each data.history as reflection (reflection.frequency + reflection.period_start)}
				<details>
					<summary>{reflection.frequency} · {reflection.period_start}</summary>
					<p>{reflection.notes || 'Reflection saved.'}</p>
					{#if reflection.coaching}<p>{reflection.coaching.pattern}</p>
						<p>Experiment: {reflection.coaching.experiment}</p>{/if}
				</details>
			{/each}
		</section>
	{/if}
</main>
