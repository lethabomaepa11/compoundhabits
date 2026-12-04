<script lang="ts">
	import { resolve } from '$app/paths';
	import { Sprout, ArrowLeft, ArrowUpRight, Plus } from '@lucide/svelte';
	import { habitTone } from '#lib/progress.js';
	import { createMembershipState } from '#lib/states/system-membership.state.svelte.js';
	import DetailsForm from '#lib/components/custom/DetailsForm.svelte';
	let { data, form } = $props();
	const state = createMembershipState(() => ({ data }));
</script>

<svelte:head><title>{data.system.name} · CompoundHabits</title></svelte:head>
<main>
	<a class="text-link muted" href={resolve('/(app)')}><ArrowLeft size={13} />Overview</a>
	<div class="page-heading" style="margin-top:25px">
		<div>
			<p class="eyebrow">{data.system.category} · Your system</p>
			<h1 class="serif">{data.system.name}.</h1>
			<p>{data.system.description || 'Related habits, growing together.'}</p>
		</div>
		<a class="btn" href={resolve('/(app)/capture')}><Plus size={15} />New intention</a>
	</div>
	<DetailsForm label="Edit system" name={data.system.name} description={data.system.description} feedback={form} />
	<div class="section-heading">
		<h2>Habits in this system <span>{state.habits.length}</span></h2>
	</div>
	<button
		class="btn secondary small"
		onclick={() => (state.editing = !state.editing)}
		aria-expanded={state.editing}>Manage habits</button
	>
	{#if state.editing}
		<form class="panel" onsubmit={state.saveMembership}>
			<label class="form-field"
				>Move to
				<select bind:value={state.destination} onchange={() => (state.selected = [])}>
					<option value="current">{data.system.name}</option>
					<option value="">Ungrouped</option>
					{#each data.systems.filter((system) => system.id !== data.system.id) as system (system.id)}
						<option value={system.id}>{system.name}</option>
					{/each}
				</select>
			</label>
			<label class="form-field">Find a habit <input bind:value={state.search} /></label>
			{#each state.choices as habit (habit.id)}
				<label class="system-row">
					<input type="checkbox" value={habit.id} bind:group={state.selected} />
					{habit.name} · {data.systems.find((system) => system.id === habit.system_id)?.name ||
						'Ungrouped'}
				</label>
			{:else}
				<p>No habits match.</p>
			{/each}
			{#if state.selectedHabits.length}<p>
					{state.selectedHabits.map((habit) => habit.name).join(', ')}
				</p>{/if}
			<button
				class="btn small"
				disabled={state.busy || !state.selected.length || state.selected.length > 100}
				>Move {state.selected.length} selected</button
			>
			<p role="status">{state.message}</p>
		</form>
	{/if}
	<div class="habit-directory">
		{#each state.habits as habit (habit.id)}<a
				class="habit-card {habitTone(habit.name)}"
				href={resolve('/(app)/habit/[slug]', { slug: habit.id })}
				><div class="habit-card-top">
					<span class="habit-icon"><Sprout size={18} /></span><ArrowUpRight size={15} />
				</div>
				<h2 style="font-size:16px;font-weight:600">{habit.name}</h2>
				<p class="habit-description">{habit.description}</p>
				<div class="habit-card-footer">
					<span class="habit-count">{habit.activity_count || 0} moments logged</span>
				</div></a
			>{:else}<div class="habit-empty">
				<Sprout size={30} />
				<div>
					<h2 class="serif" style="font-size:28px">Room for something good.</h2>
					<p>Describe a new habit and mention “{data.system.name}” to connect it to this system.</p>
					<a class="text-link" href={resolve('/(app)/capture')} style="margin-top:12px"
						>Add your first habit <ArrowUpRight size={13} /></a
					>
				</div>
			</div>{/each}
	</div>
</main>
