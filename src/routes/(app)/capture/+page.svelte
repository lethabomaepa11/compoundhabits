<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, BookOpen } from '@lucide/svelte';
	import HabitInputText from '#lib/components/custom/HabitInputText.svelte';
	import ManualTracking from '#lib/components/custom/ManualTracking.svelte';
	import SystemSuggestion from '#lib/components/custom/SystemSuggestion.svelte';
	import DetailsForm from '#lib/components/custom/DetailsForm.svelte';
	let { data, form } = $props();
</script>

<svelte:head><title>New entry · CompoundHabits</title></svelte:head>
<main class="capture-workspace">
	<a class="text-link muted" href={resolve('/(app)')}><ArrowLeft size={14} /> Back to overview</a>
	<div class="page-heading">
		<div>
			<p class="eyebrow">New entry</p>
			<h1 class="serif">{data.ai?.active ? 'Start with your words.' : 'Add an entry'}</h1>
			<p>Log something you did, describe a habit, or bring related habits into a system.</p>
		</div>
	</div>
	{#snippet manualEntry()}
		<ManualTracking habits={data.habits} targets={data.targets} ai={data.ai?.active} reminders={data.reminders} />
	{/snippet}
	{#if data.ai?.active}
		<HabitInputText userId={data.profile?.id || ''} expanded />
		<details class="panel"><summary>Add manually</summary>{@render manualEntry()}</details>
		{#if data.habits.length > 1}<SystemSuggestion systems={data.systems} />{/if}
	{:else}
		{@render manualEntry()}
	{/if}
	<DetailsForm label="Create system manually" feedback={form} />
	<div class="capture-page-footer">
		<a class="text-link" href={resolve('/(app)/journal')}
			><BookOpen size={14} /> Open your journal</a
		>
	</div>
</main>
