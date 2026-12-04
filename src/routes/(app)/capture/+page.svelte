<script lang="ts">
	import ActionDialog from '#lib/components/custom/ActionDialog.svelte';
	import { resolve } from '$app/paths';
	import HabitInputText from '#lib/components/custom/HabitInputText.svelte';
	import ManualTracking from '#lib/components/custom/ManualTracking.svelte';
	let { data } = $props();
</script>

<svelte:head><title>New entry · CompoundHabits</title></svelte:head>
<main class="capture-workspace">
	<h1 class="serif">{data.manual ? 'Log an entry manually' : 'What happened today?'}</h1>
	{#if !data.manual}
		<HabitInputText userId={data.profile?.id || ''} expanded />
		<a class="text-link" href={resolve('/(app)/capture') + '?mode=manual'}>Add manually</a>
	{:else}
		<ActionDialog title="Log completion" initiallyOpen>
			<ManualTracking
				draftOwner={data.profile?.id}
				habits={data.habits}
				targets={data.targets}
				ai
				reminders={data.reminders}
			/>
		</ActionDialog>
		<a class="text-link" href={resolve('/(app)/capture')}>Write naturally</a>
	{/if}
</main>
