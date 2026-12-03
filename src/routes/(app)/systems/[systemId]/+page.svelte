<script lang="ts">
	import { resolve } from '$app/paths';
	import { Sprout, ArrowLeft, ArrowUpRight, Plus } from '@lucide/svelte';
	import { habitTone } from '#lib/progress.js';
	let { data } = $props();
	const habits = $derived(data.habits.filter((habit) => habit.system_id === data.system.id));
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
