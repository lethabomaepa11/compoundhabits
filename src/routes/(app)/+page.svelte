<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, Check, Sparkles } from '@lucide/svelte';
	import GrowthArt from '#lib/components/custom/GrowthArt.svelte';
	import HabitInputText from '#lib/components/custom/HabitInputText.svelte';
	import { habitTone, readableDate } from '#lib/progress.js';
	import { createTodayState } from '#lib/states/today.state.svelte.js';
	let { data } = $props();
	const state = createTodayState(() => ({ data }));
</script>

<svelte:head
	><title
		>{data.isLoggedIn ? 'Your space' : 'Small steps. A life that feels like you.'} · CompoundHabits</title
	><meta
		name="description"
		content="A calmer way to build habits. Capture your intentions, log the little wins, and watch your everyday actions add up."
	/>
	<meta property="og:title" content="CompoundHabits — Small habits. A life that adds up." />
	<meta
		property="og:description"
		content="Turn everyday actions into lasting progress. Start your next small win."
	/>
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://compoundhabits.mosaictalent.co.za/" />
	<meta
		property="og:image"
		content="https://compoundhabits.mosaictalent.co.za/marketing/compoundhabits-ad-banner.png"
	/>
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="CompoundHabits — Small habits. A life that adds up." />
	<meta
		name="twitter:image"
		content="https://compoundhabits.mosaictalent.co.za/marketing/compoundhabits-ad-banner.png"
	/>
</svelte:head>

{#if !data.isLoggedIn}
	<main>
		<section class="landing-hero">
			<div class="landing-copy">
				<p class="eyebrow">A little intention. A lasting difference.</p>
				<h1 class="serif">Small steps.<br />A life that feels<br />like <em>you.</em></h1>
				<p>
					You don’t need a whole new you. Just a little space to notice what matters, build better
					habits, and keep showing up.
				</p>
				<div class="landing-cta">
					<a class="btn" href={resolve('/(auth)/signup')}
						>Start your next chapter <ArrowRight size={16} /></a
					>
				</div>
				<p class="landing-reassurance">Your words. Your pace. Your progress.</p>
			</div>
			<div class="landing-visual">
				<GrowthArt large />
				<div class="floating-note">
					<span class="eyebrow">A little win, in your own words</span>
					<p>“Took the long way home.<br />Twenty minutes, just for me.”</p>
					<span style="display:flex;align-items:center;gap:5px"
						><Check size={12} />Every small action has a place.</span
					>
				</div>
			</div>
		</section>
		<section class="landing-steps" aria-label="How it works">
			{#each [{ number: '01', title: 'Say it simply.', text: 'Tell us what you want to build, or what you did. Just the way you’d write it in a journal.' }, { number: '02', title: 'Give it a little structure.', text: 'Review your entry, connect it to a habit, and make sure it feels right. You’re always in charge.' }, { number: '03', title: 'See the small things add up.', text: 'Your intentions become habits. Your little wins become a story of progress you can actually see.' }] as step (step.number)}<div
					class="landing-step"
				>
					<span>{step.number}</span>
					<h2>{step.title}</h2>
					<p>{step.text}</p>
				</div>{/each}
		</section>
	</main>
{:else}
	<main>
		<div class="page-heading">
			<h1 class="serif">Overview</h1>
			<a class="btn secondary" href={resolve('/(app)/review')}
				>Reflect on your progress <ArrowRight size={15} /></a
			>
		</div>
		<section class="desktop-entry" aria-labelledby="quick-entry-heading">
			<h2 id="quick-entry-heading">Add an entry</h2>
			<HabitInputText userId={data.profile?.id || ''} />
			<a class="text-link" href={resolve('/(app)/capture') + '?mode=manual'}>Add manually</a>
		</section>
		<div class="dashboard-grid">
			<div class="main-column">
				<section id="journal">
					<div class="section-heading">
						<h2>The little wins <span>{state.todayCount} completed today</span></h2>
						<div class="filter-tabs" aria-label="Filter activity">
							<button
								class:active={state.journalFilter === 'all'}
								aria-pressed={state.journalFilter === 'all'}
								onclick={() => (state.journalFilter = 'all')}>Recent</button
							><button
								class:active={state.journalFilter === 'today'}
								aria-pressed={state.journalFilter === 'today'}
								onclick={() => (state.journalFilter = 'today')}>Today</button
							>
						</div>
					</div>
					<div class="journal">
						{#each state.activities as activity (activity.id)}<article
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
											>{/if}<time datetime={activity.occurred_on}
											>{activity.occurred_on === state.today
												? 'Today'
												: readableDate(activity.occurred_on)}</time
										>
									</div>
								</div>
							</article>{:else}<div class="journal-empty">
								<Sparkles size={19} style="color:#829966;margin-bottom:10px" />
								<p>
									{state.journalFilter === 'today'
										? 'No entries recorded today.'
										: 'Your completed entries will appear here.'}
								</p>
							</div>{/each}
					</div>
				</section>
			</div>
			<aside class="side-column" aria-label="Your progress">
				{#if data.reminders.some((reminder) => reminder.pending_today)}
					<section class="panel">
						<h2 class="panel-title">Due today</h2>
						{#each data.habits.filter( (habit) => data.reminders.some((reminder) => reminder.habit_id === habit.id && reminder.pending_today) ) as habit (habit.id)}
							<a class="system-row" href={resolve('/(app)/habit/[slug]', { slug: habit.id })}
								>{habit.name}</a
							>
						{/each}
					</section>
				{/if}
				<section class="panel">
					<div class="panel-header">
						<h2 class="panel-title">Finding your rhythm</h2>
						<span class="tiny-tag">Last 7 days</span>
					</div>
					<div class="stats-top">
						<strong class="stats-number">{state.weekTotal}</strong><span class="stats-caption"
							>{state.weekTotal === 1 ? 'little win' : 'little wins'}</span
						>
					</div>
					<p style="font-size:10px;color:var(--muted-foreground)">
						{state.activeWeekDays
							? `You showed up on ${state.activeWeekDays} of the last 7 days.`
							: 'Every day is another place to begin.'}
					</p>
					<div
						class="week-chart"
						role="img"
						aria-label={`Activities in the last seven days: ${state.week.map((day) => `${day.day}: ${day.count}`).join(', ')}`}
					>
						{#each state.week as day (day.day)}<div class="week-column">
								<div class="week-bar-track" title={`${day.day}: ${day.count} activities`}>
									<div
										class="week-bar"
										style:height={`${day.count ? Math.max(12, (day.count / state.maxCount) * 100) : 4}%`}
									></div>
								</div>
								<span>{day.label}</span>
							</div>{/each}
					</div>
					<div class="stats-divider">
						<div class="stat-small">
							<strong>{data.totalActivities}</strong><span>Total moments</span>
						</div>
						<div class="stat-small"><strong>{data.activeDays}</strong><span>Active days</span></div>
						<div class="stat-small">
							<strong>{data.habits.length}</strong><span>Growing habits</span>
						</div>
					</div>
				</section>
			</aside>
		</div>
		<p class="page-footnote">A little better. A little kinder. A little more you.</p>
	</main>
{/if}

<style>
	.desktop-entry {
		margin-bottom: 1.5rem;
	}

	.desktop-entry h2 {
		margin-bottom: 0.5rem;
	}

	@media (max-width: 650px) {
		.desktop-entry {
			display: none;
		}
	}
</style>
