<script lang="ts">
	import { enhance } from '$app/forms';
	let { data, form } = $props();
</script>

<svelte:head><title>Planner · CompoundHabits</title></svelte:head>

<h1>Planner</h1>
<form method="POST" action="?/create" use:enhance class="capture-preview">
	<input type="hidden" name="id" value={data.requestId} />
	<label class="form-field">Task <input name="title" required maxlength="500" /></label>
	<div class="draft-dates">
		<label class="form-field">Due date <input type="date" name="dueOn" required /></label>
		<label class="form-field">Time (optional) <input type="time" name="dueTime" /></label>
	</div>
	<button class="btn small" type="submit">Add task</button>
</form>
{#if form?.message}<p role="status">{form.message}</p>{/if}
<ul>
	{#each data.plans as plan (plan.id)}
		<li class="system-row">
			<div>
				<strong>{plan.title}</strong>
				<p>{plan.dueOn}{plan.dueTime ? ' · ' + plan.dueTime : ''}</p>
			</div>
			<form method="POST" action="?/progress" use:enhance>
				<input type="hidden" name="id" value={plan.id} />
				<button
					class="btn secondary small"
					type="submit"
					name="completed"
					value={String(!plan.completed)}
				>
					{plan.completed ? 'Reopen' : 'Complete task'}
				</button>
			</form>
		</li>
	{:else}
		<li>No tasks planned.</li>
	{/each}
</ul>

<style>
	.draft-dates {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}
</style>
