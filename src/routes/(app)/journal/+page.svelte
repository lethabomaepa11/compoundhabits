<script lang="ts">
	import { resolve } from '$app/paths';
	import { Check, BookOpen, ArrowLeft, ArrowRight, Plus } from '@lucide/svelte';
	import { habitTone, readableDate } from '#lib/progress.js';
	let { data } = $props();
</script>

<svelte:head><title>Activity journal · CompoundHabits</title></svelte:head>
<main style="max-width:900px">
	<div class="page-heading">
		<div>
			<p class="eyebrow">Your small actions, all together</p>
			<h1 class="serif">The activity journal.</h1>
			<p>A record of showing up. Every little win has a place.</p>
		</div>
		<a class="btn" href={resolve('/(app)/capture')}><Plus size={15} />New entry</a>
	</div>
	<div class="journal">
		{#each data.activities as activity (activity.id)}<article
				class="journal-row {habitTone(activity.habit_name)}"
			>
				<span class="habit-icon"><Check size={15} /></span>
				<div class="journal-text">
					<p>{activity.text}</p>
					{#if activity.outcome === 'missed'}<span class="muted"
							>Setback · does not count toward your target</span
						>{/if}
					<div class="journal-meta">
						<a href={resolve('/(app)/habit/[slug]', { slug: activity.habit_id })}
							>{activity.habit_name}</a
						>{#if activity.quantity !== null}<span class="journal-quantity"
								>{activity.quantity} {activity.unit || ''}</span
							>{/if}<time datetime={activity.occurred_on}>{readableDate(activity.occurred_on)}</time
						>
					</div>
				</div>
			</article>{:else}<div class="journal-empty">
				<BookOpen size={24} style="margin-bottom:15px" />
				<p>
					{data.currentPage > 1
						? 'There are no more entries on this page.'
						: 'Your story is waiting for its first little win.'}
				</p>
			</div>{/each}
	</div>
	<nav
		aria-label="Journal pages"
		style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;gap:15px"
	>
		{#if data.currentPage > 1}<a
				class="btn secondary small"
				href={resolve(`/(app)/journal?page=${data.currentPage - 1}`)}
				><ArrowLeft size={13} />Newer entries</a
			>{:else}<span></span>{/if}<span class="muted" style="font-size:11px"
			>Page {data.currentPage}</span
		>{#if data.hasMore}<a
				class="btn secondary small"
				href={resolve(`/(app)/journal?page=${data.currentPage + 1}`)}
				>Older entries<ArrowRight size={13} /></a
			>{:else}<span></span>{/if}
	</nav>
</main>
