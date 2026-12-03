<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, BookOpen } from '@lucide/svelte';
	import HabitInputText from '#lib/components/custom/HabitInputText.svelte';
	let { data } = $props();
</script>

<svelte:head><title>New entry ? CompoundHabits</title></svelte:head>
<main class="capture-workspace">
	<a class="text-link muted" href={resolve('/(app)')}><ArrowLeft size={14} /> Back to overview</a>
	<div class="page-heading">
		<div>
			<p class="eyebrow">A little room to reflect</p>
			<h1 class="serif">Start with your words.</h1>
			<p>Log something you did, describe a habit, or bring related habits into a system.</p>
		</div>
	</div>
	<HabitInputText userId={data.profile?.id || ''} expanded />
	<div class="capture-page-footer">
		<p>Write naturally. If something is unclear, we will ask. You always review before saving.</p>
		<a class="text-link" href={resolve('/(app)/journal')}
			><BookOpen size={14} /> Open your journal</a
		>
	</div>
</main>
