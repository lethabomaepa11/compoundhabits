<script lang="ts">
	import { resolve } from '$app/paths';
	import { Sprout, ArrowUpRight, Plus, Search } from '@lucide/svelte';
	import { habitTone } from '#lib/progress.js';
	import { createHabitDirectoryState } from '#lib/states/habit-directory.state.svelte.js';
	import DetailsForm from '#lib/components/custom/DetailsForm.svelte';
	import SystemSuggestion from '#lib/components/custom/SystemSuggestion.svelte';
	let { data, form } = $props();
	const state = createHabitDirectoryState(() => ({ data }));
</script>

<svelte:head><title>My habits · CompoundHabits</title></svelte:head>
<main>
	<div class="page-heading">
		<div>
			<p class="eyebrow">Little practices. Lasting possibilities.</p>
			<h1 class="serif">Your growing habits.</h1>
			<p>A home for the things you keep making room for.</p>
		</div>
		<a class="btn" href={resolve('/(app)/capture') + '?mode=manual'}><Plus size={15} />New habit</a>
	</div>
	<label class="search-field"
		><Search size={16} /><input
			aria-label="Search habits"
			placeholder="Find a habit…"
			bind:value={state.search}
		/></label
	>
	<div class="habit-directory">
		{#each state.habits as habit (habit.id)}<a
				class="habit-card {habitTone(habit.name)}"
				href={resolve('/(app)/habit/[slug]', { slug: habit.id })}
				><div class="habit-card-top">
					<span class="habit-icon"><Sprout size={18} /></span><ArrowUpRight size={15} />
				</div>
				<h2 style="font-size:16px;font-weight:600">{habit.name}</h2>
				<p class="habit-description">
					{habit.description || 'One small action, one day at a time.'}
				</p>
				<div class="habit-card-footer">
					<span class="habit-count">{habit.activity_count || 0} moments logged</span><span
						>{data.systems.find((system) => system.id === habit.system_id)?.name ||
							'Personal'}</span
					>
				</div></a
			>{:else}<div class="habit-empty">
				<Sprout size={30} />
				<div>
					<h2 class="serif" style="font-size:28px">
						{state.search ? 'Nothing here by that name.' : 'A little possibility starts here.'}
					</h2>
					<p>
						{state.search
							? 'Try a different search.'
							: 'Describe a habit you’d like to build in your next entry.'}
					</p>
					{#if !state.search}<a
							class="text-link"
							style="margin-top:12px"
							href={resolve('/(app)/capture') + '?mode=manual'}
							>Create your first habit <ArrowUpRight size={13} /></a
						>{/if}
				</div>
			</div>{/each}
	</div>
	<section aria-label="Systems">
		<DetailsForm label="Create system manually" feedback={form} />
		{#if data.ai?.active && data.habits.length > 1}
			<details class="panel">
				<summary>Organize related habits</summary><SystemSuggestion systems={data.systems} />
			</details>
		{/if}
	</section>
</main>
