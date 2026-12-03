<script lang="ts">
	import { resolve } from '$app/paths';
	import { invalidate } from '$app/navigation';
	import { Sprout, ArrowLeft, ArrowUpRight, Plus } from '@lucide/svelte';
	import { habitTone } from '#lib/progress.js';
	let { data } = $props();
	const habits = $derived(data.habits.filter((habit) => habit.system_id === data.system.id));
	let editing = $state(false);
	let selected = $state<string[]>([]);
	let destination = $state('current');
	let search = $state('');
	let busy = $state(false);
	let message = $state('');
	const choices = $derived(
		data.habits.filter(
			(habit) =>
				(destination === 'current'
					? habit.system_id !== data.system.id
					: habit.system_id === data.system.id) &&
				habit.name.toLowerCase().includes(search.toLowerCase())
		)
	);
	const selectedHabits = $derived(data.habits.filter((habit) => selected.includes(habit.id)));
	async function saveMembership(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !selectedHabits.length) return;
		busy = true;
		message = '';
		try {
			const response = await fetch('/api/system-membership', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					destination: destination === 'current' ? data.system.id : destination || null,
					habits: selectedHabits.map((habit) => ({ id: habit.id, current: habit.system_id }))
				})
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not move habits.');
			selected = [];
			await invalidate('app:habits');
			message = 'Membership updated.';
		} catch (cause) {
			message = cause instanceof Error ? cause.message : 'Could not move habits.';
		} finally {
			busy = false;
		}
	}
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
	<div class="section-heading"><h2>Habits in this system <span>{habits.length}</span></h2></div>
	<button class="btn secondary small" onclick={() => (editing = !editing)} aria-expanded={editing}
		>Manage habits</button
	>
	{#if editing}
		<form class="panel" onsubmit={saveMembership}>
			<label class="form-field"
				>Move to
				<select bind:value={destination} onchange={() => (selected = [])}>
					<option value="current">{data.system.name}</option>
					<option value="">Ungrouped</option>
					{#each data.systems.filter((system) => system.id !== data.system.id) as system (system.id)}
						<option value={system.id}>{system.name}</option>
					{/each}
				</select>
			</label>
			<label class="form-field">Find a habit <input bind:value={search} /></label>
			{#each choices as habit (habit.id)}
				<label class="system-row">
					<input type="checkbox" value={habit.id} bind:group={selected} />
					{habit.name} · {data.systems.find((system) => system.id === habit.system_id)?.name ||
						'Ungrouped'}
				</label>
			{:else}
				<p>No habits match.</p>
			{/each}
			{#if selectedHabits.length}<p>{selectedHabits.map((habit) => habit.name).join(', ')}</p>{/if}
			<button class="btn small" disabled={busy || !selected.length || selected.length > 100}
				>Move {selected.length} selected</button
			>
			<p role="status">{message}</p>
		</form>
	{/if}
	<div class="habit-directory">
		{#each habits as habit (habit.id)}<a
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
