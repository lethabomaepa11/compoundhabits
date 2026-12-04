<script lang="ts">
	import { resolve } from '$app/paths';
	import HabitInputText from '#lib/components/custom/HabitInputText.svelte';
	import ManualTracking from '#lib/components/custom/ManualTracking.svelte';
	let { data } = $props();
</script>

<svelte:head><title>New entry · CompoundHabits</title></svelte:head>
<main class="capture-workspace">
	<h1 class="serif">New entry</h1>
	{#if data.ai?.active && !data.manual}
		<HabitInputText userId={data.profile?.id || ''} expanded />
		<a class="text-link" href={resolve('/(app)/capture') + '?mode=manual'}>Add manually</a>
	{:else}
		<ManualTracking
			draftOwner={data.profile?.id}
			habits={data.habits}
			targets={data.targets}
			ai={data.ai?.active}
			reminders={data.reminders}
		/>
		{#if data.ai?.active}<a class="text-link" href={resolve('/(app)/capture')}>Write naturally</a
			>{/if}
	{/if}
</main>
