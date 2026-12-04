import type { PageData } from '../../routes/(app)/$types';
import { onMount } from 'svelte';
import { dateKey, daySeries } from '#lib/progress.js';

export function createTodayState(props: () => { data: PageData }) {
	const model = $state({
		today: new Date().toISOString().slice(0, 10),
		journalFilter: 'all'
	});

	const data = $derived(props().data);

	const week = $derived(daySeries(data.daily || [], model.today));

	const todayCount = $derived(week.find((day) => day.day === model.today)?.count ?? 0);

	const weekTotal = $derived(week.reduce((sum, day) => sum + day.count, 0));

	const activeWeekDays = $derived(week.filter((day) => day.count > 0).length);

	const maxCount = $derived(Math.max(1, ...week.map((day) => day.count)));

	const activities = $derived(
		data.activities.filter(
			(activity) => model.journalFilter !== 'today' || activity.occurred_on === model.today
		)
	);

	onMount(() => {
		model.today = dateKey(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
	});
	return {
		get today() {
			return model.today;
		},
		set today(value: typeof model.today) {
			model.today = value;
		},
		get journalFilter() {
			return model.journalFilter;
		},
		set journalFilter(value: typeof model.journalFilter) {
			model.journalFilter = value;
		},
		get week() {
			return week;
		},
		get todayCount() {
			return todayCount;
		},
		get weekTotal() {
			return weekTotal;
		},
		get activeWeekDays() {
			return activeWeekDays;
		},
		get maxCount() {
			return maxCount;
		},
		get activities() {
			return activities;
		}
	};
}
