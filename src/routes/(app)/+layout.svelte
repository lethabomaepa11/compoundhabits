<script lang="ts">
	import { goto, refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import {
		LayoutDashboard,
		Sprout,
		BookOpen,
		Plus,
		Menu,
		ChevronRight,
		LogOut,
		Download,
		X
	} from '@lucide/svelte';
	import Brand from '#lib/components/custom/Brand.svelte';
	import ThemeToggle from '#lib/components/custom/ThemeToggle.svelte';
	import { authClient } from '#lib/auth-client.js';
	import { toast } from 'svelte-sonner';
	let { children, data } = $props();
	let menuOpen = $state(false);
	let signingOut = $state(false);
	let date = $state('A little better, every day');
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
		date = new Intl.DateTimeFormat('en', {
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		}).format(new Date());
	});
	$effect(() => {
		void page.url.pathname;
		void page.url.hash;
		menuOpen = false;
	});
	async function signOut() {
		signingOut = true;
		try {
			const result = await authClient.signOut();
			if (result.error) throw new Error(result.error.message);
			if (data.profile) localStorage.removeItem(`compoundhabits:draft:${data.profile.id}`);
			await refreshAll();
			await goto(resolve('/(app)'));
		} catch {
			toast.error('Could not log out. Please try again.');
		} finally {
			signingOut = false;
		}
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape') menuOpen = false;
	}}
/>

{#if data.isLoggedIn}
	<a class="skip-link" href="#main-content">Skip to content</a>
	<div class="workspace">
		{#if menuOpen}<button
				class="mobile-backdrop open"
				aria-label="Close navigation"
				onclick={() => (menuOpen = false)}
			></button>{/if}
		<aside id="app-navigation" class="app-rail" class:open={menuOpen} aria-label="Main navigation">
			<a class="rail-brand" href={resolve('/(app)')} aria-label="CompoundHabits home"><Brand /></a>
			<div class="rail-mobile-controls">
				<ThemeToggle /><button
					class="icon-btn"
					aria-label="Close navigation"
					onclick={() => (menuOpen = false)}><X size={18} /></button
				>
			</div>
			<p class="rail-label">Your space</p>
			<nav class="rail-nav">
				<a
					href={resolve('/(app)')}
					class:active={currentSection === 'overview'}
					aria-current={currentSection === 'overview' ? 'page' : undefined}
					><LayoutDashboard size={16} /> Overview</a
				>
				<a
					href={resolve('/(app)/habits')}
					class:active={currentSection === 'habits' || currentSection === 'habit'}
					aria-current={currentSection === 'habits' ? 'page' : undefined}
					onclick={() => (menuOpen = false)}
					><Sprout size={16} /> My habits
					<span style="margin-left:auto;font-size:10px">{data.habits.length}</span></a
				>
				<a
					href={resolve('/(app)/journal')}
					class:active={currentSection === 'journal'}
					aria-current={currentSection === 'journal' ? 'page' : undefined}
					onclick={() => (menuOpen = false)}><BookOpen size={16} /> Activity journal</a
				>
			</nav>
			<div class="rail-systems">
				<p class="rail-label">
					Your systems <span style="float:right">{data.systems.length}</span>
				</p>
				{#each data.systems as system (system.id)}<a
						class="rail-system"
						href={resolve('/(app)/systems/[systemId]', { systemId: system.id })}
						class:active={page.params.systemId === system.id}
						aria-current={page.params.systemId === system.id ? 'page' : undefined}
						title={system.name}
						onclick={() => (menuOpen = false)}>{system.name}</a
					>
				{:else}<p class="rail-empty">
						A home for habits that grow together. Create your first system in the entry box.
					</p>{/each}
			</div>
			<a
				class="rail-system"
				href={resolve('/(app)/whats-new')}
				class:active={currentSection === 'updates'}
				aria-current={currentSection === 'updates' ? 'page' : undefined}
				>What's new <span class="release-badge">New</span></a
			>
			<a
				class="rail-system"
				href={resolve('/(app)/billing')}
				class:active={currentSection === 'billing'}
				aria-current={currentSection === 'billing' ? 'page' : undefined}>Your plan</a
			>
			<div class="rail-note">
				<p>Small steps.<br />Extraordinary you.</p>
				<span>Progress is a practice.<br />Make a little room for it today.</span>
			</div>
			<button
				class="install-action"
				style="color:#bdcdb0;margin-bottom:14px"
				onclick={() => window.dispatchEvent(new Event('compound:install'))}
				><Download size={14} /> Install your daily companion</button
			>
			<div class="rail-profile">
				<span class="avatar">{firstName.slice(0, 1)}</span>
				<div>
					<p class="profile-name">{data.profile?.name}</p>
					<p class="profile-caption">Your personal workspace</p>
				</div>
				<button onclick={signOut} disabled={signingOut} aria-label="Log out"
					><LogOut size={15} /></button
				>
			</div>
		</aside>
		<header class="topbar">
			<div class="breadcrumb">
				<button
					class="icon-btn mobile-menu"
					aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
					aria-expanded={menuOpen}
					onclick={() => (menuOpen = !menuOpen)}
					>{#if menuOpen}<X size={16} />{:else}<Menu size={16} />{/if}</button
				><span>Your space</span><ChevronRight size={12} /><strong>{sectionTitle}</strong>
			</div>
			<div class="topbar-actions">
				<span class="date-pill">{date}</span><ThemeToggle /><a
					class="btn small"
					href={resolve('/(app)/capture')}><Plus size={14} /> New entry</a
				>
			</div>
		</header>
		<div id="main-content" class="page-content">{@render children()}</div>
		<nav class="mobile-bottom-nav" aria-label="Quick navigation">
			<a
				href={resolve('/(app)')}
				class:active={currentSection === 'overview'}
				aria-current={currentSection === 'overview' ? 'page' : undefined}
				><LayoutDashboard size={19} />Overview</a
			><a
				href={resolve('/(app)/habits')}
				class:active={currentSection === 'habits' || currentSection === 'habit'}
				aria-current={currentSection === 'habits' ? 'page' : undefined}
				><Sprout size={19} />Habits</a
			><a
				class="mobile-add"
				aria-current={currentSection === 'capture' ? 'page' : undefined}
				href={resolve('/(app)/capture')}
				aria-label="New entry"><Plus size={22} /></a
			><a
				href={resolve('/(app)/journal')}
				class:active={currentSection === 'journal'}
				aria-current={currentSection === 'journal' ? 'page' : undefined}
				><BookOpen size={19} />Journal</a
			><button
				class="mobile-menu-action"
				aria-label="Open navigation"
				aria-expanded={menuOpen}
				aria-controls="app-navigation"
				onclick={() => (menuOpen = !menuOpen)}><Menu size={19} />Menu</button
			>
		</nav>
	</div>
{:else}
	<div class="public-shell">
		<header class="public-nav">
			<a href={resolve('/(app)')} aria-label="CompoundHabits home"><Brand /></a>
			<div class="public-actions">
				<ThemeToggle /><a class="text-link" href={resolve('/(auth)/login')}>Log in</a><a
					class="btn small"
					href={resolve('/(auth)/signup')}>Find your rhythm <ChevronRight size={13} /></a
				>
			</div>
		</header>
		{@render children()}
		<footer class="public-footer">
			<a class="text-link" href={resolve('/(app)/whats-new')}>What's new</a>
			<span>CompoundHabits · Small actions, lasting change.</span><button
				class="install-action"
				onclick={() => window.dispatchEvent(new Event('compound:install'))}
				><Download size={12} />Make yourself at home. Install the app.</button
			>
		</footer>
	</div>
{/if}
