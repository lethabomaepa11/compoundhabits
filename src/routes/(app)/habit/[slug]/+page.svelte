<script lang="ts">
	import ActionDialog from '#lib/components/custom/ActionDialog.svelte';
	import SetbackReflection from '#lib/components/custom/SetbackReflection.svelte';
	import { resolve } from '$app/paths';
	import { ArrowLeft, Check, Sprout, ArrowUpRight } from '@lucide/svelte';
	import ManualTracking from '#lib/components/custom/ManualTracking.svelte';
	import ReminderSettings from '#lib/components/custom/ReminderSettings.svelte';
	import GrowthArt from '#lib/components/custom/GrowthArt.svelte';
	import { habitTone, readableDate } from '#lib/progress.js';
	import { createHabitDetailState } from '#lib/states/habit-detail.state.svelte.js';
	import DetailsForm from '#lib/components/custom/DetailsForm.svelte';
	let { data, form } = $props();
	const state = createHabitDetailState(() => ({ data }));
</script>

<svelte:head><title>{data.habit.name} · CompoundHabits</title></svelte:head>
<main>
	<a class="text-link muted" style="margin-bottom:26px" href={resolve('/(app)')}
		><ArrowLeft size={13} />Back to your space</a
	>
	<div class="page-heading">
		<div>
			<p class="eyebrow">{data.habit.system_name || 'One of your growing habits'}</p>
			<h1 class="serif">{data.habit.name}<span style="color:#91a873">.</span></h1>
			<p style="max-width:650px">
				{data.habit.description ||
					'Your small steps have a home here. Keep making a little space for them.'}
			</p>
		</div>
	</div>
	<DetailsForm
		label="Edit habit"
		name={data.habit.name}
		description={data.habit.description}
		feedback={form}
	/>
	<div class="dashboard-grid">
		<div class="main-column">
			{#if state.needsReflection}
				<SetbackReflection habitName={data.habit.name} ai />
			{/if}
			<ReminderSettings
				habitId={data.habit.id}
				reminder={data.reminders.find((reminder) => reminder.habit_id === data.habit.id)}
			/>
			<ActionDialog title="Log completion">
				<ManualTracking
					habits={data.habits}
					fixedHabit={data.habit.id}
					reminders={data.reminders}
					targets={data.targets}
				/>
			</ActionDialog>
			<section>
				<div class="section-heading">
					<h2>Your story so far <span>Recent 100 moments</span></h2>
				</div>
				<div class="journal">
					{#each data.activities as activity (activity.id)}<article
							class="journal-row {habitTone(data.habit.name)}"
						>
							<span class="habit-icon"><Check size={15} /></span>
							<div class="journal-text">
								<p>{activity.text}</p>
								{#if activity.outcome === 'missed'}<span class="muted"
										>Setback · does not count toward your target</span
									>{/if}
								<div class="journal-meta">
									{#if activity.quantity !== null}<span class="journal-quantity"
											>{activity.quantity} {activity.unit || ''}</span
										>{/if}<time datetime={activity.occurred_on}
										>{readableDate(activity.occurred_on)}</time
									>
								</div>
							</div>
						</article>{:else}<div class="journal-empty">
							<Sprout size={22} style="margin-bottom:12px" />
							<p>
								A habit begins with an intention.<br />Tell us about your first little win above.
							</p>
						</div>{/each}
				</div>
			</section>
		</div>
		<aside class="side-column">
			<section class="panel">
				<p class="eyebrow">One action at a time</p>
				<div class="stats-top">
					<strong class="stats-number">{state.summary?.activity_count || 0}</strong><span
						class="stats-caption">moments logged</span
					>
				</div>
				<p style="font-size:11px;line-height:1.8;color:var(--muted-foreground)">
					{state.summary?.last_activity
						? `Last little win: ${readableDate(state.summary.last_activity)}`
						: 'Your first little win is still ahead of you.'}
				</p>
				<div class="stats-divider">
					<a class="text-link" href="#capture">Add another moment <ArrowUpRight size={13} /></a>
				</div>
			</section>
			<section class="growth-panel">
				<p class="eyebrow">Trust the process</p>
				<h2>Every return<br />is a new<br />beginning.</h2>
				<p>You don’t need a perfect streak to make meaningful progress.</p>
				<GrowthArt />
			</section>
		</aside>
	</div>
</main>
