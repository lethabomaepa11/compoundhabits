<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		ArrowUpRight,
		ArrowRight,
		Plus,
		Sprout,
		Sparkles,
		Check,
		Search,
		Layers,
		MoveUpRight
	} from '@lucide/svelte';
	import HabitInputText from '#lib/components/custom/HabitInputText.svelte';
	import ManualTracking from '#lib/components/custom/ManualTracking.svelte';
	import SystemSuggestion from '#lib/components/custom/SystemSuggestion.svelte';
	import GrowthArt from '#lib/components/custom/GrowthArt.svelte';
	import { dateKey, daySeries, habitTone, readableDate } from '#lib/progress.js';
	let { data } = $props();
	let today = $state(new Date().toISOString().slice(0, 10));
	let search = $state('');
	let journalFilter = $state('all');

	const week = $derived(daySeries(data.daily || [], today));
	const weekTotal = $derived(week.reduce((sum, day) => sum + day.count, 0));
	const activeWeekDays = $derived(week.filter((day) => day.count > 0).length);
	const maxCount = $derived(Math.max(1, ...week.map((day) => day.count)));
	const habits = $derived(
		data.habits.filter((habit) => habit.name.toLowerCase().includes(search.toLowerCase()))
	);
	const activities = $derived(
		data.activities.filter(
			(activity) => journalFilter !== 'today' || activity.occurred_on === today
		)
	);
	onMount(() => {
		today = dateKey(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
	});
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
			<div>
				<p class="eyebrow">Your everyday, a little more intentional</p>
				<h1 class="serif">Today</h1>
				<p>A small step today is still a step forward. What will yours be?</p>
			</div>
			<p class="heading-date">A fresh page. A little possibility.</p>
		</div>
		<div class="dashboard-grid">
			<div class="main-column">
				<ManualTracking
					habits={data.habits}
					targets={data.targets}
					ai={data.ai?.active}
					reminders={data.reminders}
				/>
				{#if data.ai?.active}
					<p class="muted">
						AI access until {new Intl.DateTimeFormat('en-ZA', {
							dateStyle: 'medium',
							timeZone: 'UTC'
						}).format(new Date(data.ai.until))}.
					</p>
					<HabitInputText userId={data.profile?.id || ''} />
				{/if}
				<section id="habits">
					<div class="section-heading">
						<h2>Your growing habits <span>{data.habits.length}</span></h2>
						<a class="text-link" href="#manual-tracking"><Plus size={13} />Add a habit</a>
					</div>
					{#if data.habits.length > 4}<label class="search-field"
							><Search size={15} /><input
								aria-label="Find a habit"
								placeholder="Find a habit…"
								bind:value={search}
							/></label
						>{/if}
					<div class="habit-grid">
						{#each habits as habit (habit.id)}<a
								class="habit-card {habitTone(habit.name)}"
								href={resolve('/(app)/habit/[slug]', { slug: habit.id })}
								><div class="habit-card-top">
									<span class="habit-icon"><Sprout size={18} /></span><ArrowUpRight
										size={15}
										class="muted"
									/>
								</div>
								<h3>{habit.name}</h3>
								<p class="habit-description">
									{habit.description || 'One small action, one day at a time.'}
								</p>
								<div class="habit-card-footer">
									<span class="habit-count"
										>{habit.activity_count || 0}
										{(habit.activity_count || 0) === 1 ? 'moment' : 'moments'} logged</span
									><span
										>{data.systems.find((system) => system.id === habit.system_id)?.name ||
											'Personal'}</span
									>
								</div></a
							>
						{:else}{#if search}<div class="journal-empty">
									No habits match “{search}”. Try another name.
								</div>{:else}<div class="habit-empty">
									<Sprout size={35} />
									<div>
										<h3 class="serif">Start with one small thing.</h3>
										<p>
											Try “I want to read for 20 minutes each evening.”<br />Your first habit is
											just a sentence away.
										</p>
									</div>
								</div>{/if}{/each}
					</div>
				</section>
				<section id="journal">
					<div class="section-heading">
						<h2>The little wins <span>Your activity journal</span></h2>
						<div class="filter-tabs" aria-label="Filter activity">
							<button
								class:active={journalFilter === 'all'}
								aria-pressed={journalFilter === 'all'}
								onclick={() => (journalFilter = 'all')}>Recent</button
							><button
								class:active={journalFilter === 'today'}
								aria-pressed={journalFilter === 'today'}
								onclick={() => (journalFilter = 'today')}>Today</button
							>
						</div>
					</div>
					<div class="journal">
						{#each activities as activity (activity.id)}<article
								class="journal-row {habitTone(activity.habit_name)}"
							>
								<span class="habit-icon"><Check size={15} /></span>
								<div class="journal-text">
									<p>{activity.text}</p>
									<div class="journal-meta">
										<a href={resolve('/(app)/habit/[slug]', { slug: activity.habit_id })}
											>{activity.habit_name}</a
										>{#if activity.quantity !== null}<span class="journal-quantity"
												>{activity.quantity} {activity.unit || ''}</span
											>{/if}<time datetime={activity.occurred_on}
											>{activity.occurred_on === today
												? 'Today'
												: readableDate(activity.occurred_on)}</time
										>
									</div>
								</div>
							</article>{:else}<div class="journal-empty">
								<Sparkles size={19} style="color:#829966;margin-bottom:10px" />
								<p>
									{journalFilter === 'today'
										? 'A fresh page for today. Your next little win belongs here.'
										: 'This is where your small actions become a bigger story. Log your first moment above.'}
								</p>
							</div>{/each}
					</div>
				</section>
			</div>
			<aside class="side-column" aria-label="Your progress">
				<section class="panel">
					<div class="panel-header">
						<h2 class="panel-title">Finding your rhythm</h2>
						<span class="tiny-tag">Last 7 days</span>
					</div>
					<div class="stats-top">
						<strong class="stats-number">{weekTotal}</strong><span class="stats-caption"
							>{weekTotal === 1 ? 'little win' : 'little wins'}</span
						>
					</div>
					<p style="font-size:10px;color:var(--muted-foreground)">
						{activeWeekDays
							? `You showed up on ${activeWeekDays} of the last 7 days.`
							: 'Every day is another place to begin.'}
					</p>
					<div
						class="week-chart"
						role="img"
						aria-label={`Activities in the last seven days: ${week.map((day) => `${day.day}: ${day.count}`).join(', ')}`}
					>
						{#each week as day (day.day)}<div class="week-column">
								<div class="week-bar-track" title={`${day.day}: ${day.count} activities`}>
									<div
										class="week-bar"
										style:height={`${day.count ? Math.max(12, (day.count / maxCount) * 100) : 4}%`}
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
				<section class="growth-panel">
					<p class="eyebrow">A gentle reminder</p>
					<h2>Good things<br />take a little<br />growing.</h2>
					<p>Some days, showing up is the whole achievement. That counts, too.</p>
					<GrowthArt />
				</section>
				<section class="panel" id="systems">
					{#if data.ai?.active && data.habits.length > 1}<SystemSuggestion
							systems={data.systems}
						/>{/if}
					<div class="panel-header">
						<h2 class="panel-title">The bigger picture</h2>
						<Layers size={15} class="muted" />
					</div>
					{#each data.systems as system (system.id)}<a
							class="system-row"
							href={resolve('/(app)/systems/[systemId]', { systemId: system.id })}
						>
							<span class="system-dot"></span>
							<div style="flex:1;min-width:0">
								<p style="overflow-wrap:anywhere">{system.name}</p>
								<span
									>{data.habits.filter((habit) => habit.system_id === system.id).length} habits · {system.category}</span
								>
							</div>
						</a>{:else}<p
							style="font-size:11px;line-height:1.8;color:var(--muted-foreground);margin-top:15px"
						>
							Systems bring related habits together. Try “Create a wellbeing system” in your next
							entry.
						</p>{/each}<a
						class="text-link"
						style="margin-top:17px;font-size:10px"
						href="#manual-tracking">Plant a new intention <MoveUpRight size={12} /></a
					>
				</section>
			</aside>
		</div>
		<p class="page-footnote">A little better. A little kinder. A little more you.</p>
	</main>
{/if}
