import type { LayoutData } from '../../routes/(app)/$types';
import { goto, refreshAll } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';
import { onMount } from 'svelte';
import { authClient } from '#lib/auth-client.js';
import { toast } from 'svelte-sonner';

export function createWorkspaceState(props: () => { data: LayoutData }) {
	const model = $state({ menuOpen: false, signingOut: false, date: 'A little better, every day' });

	const data = $derived(props().data);

	const currentSection = $derived(
		page.url.pathname === '/billing'
			? 'billing'
			: page.url.pathname === '/whats-new'
				? 'updates'
				: page.url.pathname === '/capture'
					? 'capture'
					: page.url.pathname.startsWith('/habits')
						? 'habits'
						: page.url.pathname.startsWith('/journal')
							? 'journal'
							: page.url.pathname.startsWith('/systems')
								? 'systems'
								: page.params.slug
									? 'habit'
									: 'overview'
	);

	const sectionTitle = $derived(
		{
			billing: 'Your plan',
			updates: "What's new",
			capture: 'New entry',
			habits: 'My habits',
			journal: 'Activity journal',
			systems: 'Your systems',
			habit: 'Habit details',
			overview: 'Overview'
		}[currentSection]
	);

	const firstName = $derived(data.profile?.name.split(' ')[0] || 'You');

	onMount(() => {
		model.date = new Intl.DateTimeFormat('en', {
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		}).format(new Date());
	});

	$effect(() => {
		void page.url.pathname;
		void page.url.hash;
		model.menuOpen = false;
	});

	async function signOut() {
		model.signingOut = true;
		try {
			const result = await authClient.signOut();
			if (result.error) throw new Error(result.error.message);
			if (data.profile) localStorage.removeItem(`compoundhabits:draft:${data.profile.id}`);
			await refreshAll();
			await goto(resolve('/(app)'));
		} catch {
			toast.error('Could not log out. Please try again.');
		} finally {
			model.signingOut = false;
		}
	}
	return {
		signOut,
		get menuOpen() {
			return model.menuOpen;
		},
		set menuOpen(value: typeof model.menuOpen) {
			model.menuOpen = value;
		},
		get signingOut() {
			return model.signingOut;
		},
		set signingOut(value: typeof model.signingOut) {
			model.signingOut = value;
		},
		get date() {
			return model.date;
		},
		set date(value: typeof model.date) {
			model.date = value;
		},
		get currentSection() {
			return currentSection;
		},
		get sectionTitle() {
			return sectionTitle;
		},
		get firstName() {
			return firstName;
		}
	};
}
