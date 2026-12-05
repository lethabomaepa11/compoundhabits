<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import {
		LayoutDashboard,
		Layers,
		Sprout,
		BookOpen,
		CalendarDays,
		Plus,
		Menu,
		ChevronRight,
		LogOut,
		Download,
		X
	} from '@lucide/svelte';
	import Brand from '#lib/components/custom/Brand.svelte';
	import ThemeToggle from '#lib/components/custom/ThemeToggle.svelte';
	import { createWorkspaceState } from '#lib/states/workspace.state.svelte.js';
	let { children, data } = $props();
	const state = createWorkspaceState(() => ({ data }));
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape') state.menuOpen = false;
	}}
/>

{#if data.isLoggedIn}
	<a class="skip-link" href="#main-content">Skip to content</a>
	<div class="workspace">
		{#if state.menuOpen}<button
				class="mobile-backdrop open"
				aria-label="Close navigation"
				onclick={() => (state.menuOpen = false)}
			></button>{/if}
		<aside
			id="app-navigation"
			class="app-rail"
			class:open={state.menuOpen}
			aria-label="Main navigation"
		>
			<a class="rail-brand" href={resolve('/(app)')} aria-label="CompoundHabits home"><Brand /></a>
			<div class="rail-mobile-controls">
				<ThemeToggle /><button
					class="icon-btn"
					aria-label="Close navigation"
					onclick={() => (state.menuOpen = false)}><X size={18} /></button
				>
			</div>
			<p class="rail-label">Your space</p>
			<nav class="rail-nav">
				<a
					href={resolve('/(app)')}
					class:active={state.currentSection === 'overview'}
					aria-current={state.currentSection === 'overview' ? 'page' : undefined}
					onclick={() => (state.menuOpen = false)}><LayoutDashboard size={16} /> Overview</a
				>
				<a
					href={resolve('/(app)/habits')}
					class:active={state.currentSection === 'habits' || state.currentSection === 'habit'}
					aria-current={state.currentSection === 'habits' ? 'page' : undefined}
					onclick={() => (state.menuOpen = false)}
					><Sprout size={16} /> My habits
					<span style="margin-left:auto;font-size:10px">{data.habits.length}</span></a
				>
				<a
					href={resolve('/(app)/journal')}
					class:active={state.currentSection === 'journal'}
					aria-current={state.currentSection === 'journal' ? 'page' : undefined}
					onclick={() => (state.menuOpen = false)}><BookOpen size={16} /> Activity journal</a
				>
				<a
					href={resolve('/(app)/planner')}
					class:active={state.currentSection === 'planner'}
					aria-current={state.currentSection === 'planner' ? 'page' : undefined}
					onclick={() => (state.menuOpen = false)}><CalendarDays size={16} /> Planner</a
				>
				<a
					href={resolve('/(app)/systems')}
					class:active={state.currentSection === 'systems'}
					aria-current={state.currentSection === 'systems' && !page.params.systemId
						? 'page'
						: undefined}
					onclick={() => (state.menuOpen = false)}><Layers size={16} /> Systems</a
				>
			</nav>
			<div class="rail-systems">
				<p class="rail-label">Your systems</p>
				{#each data.systems as system (system.id)}<a
						class="rail-system"
						href={resolve('/(app)/systems/[systemId]', { systemId: system.id })}
						class:active={page.params.systemId === system.id}
						aria-current={page.params.systemId === system.id ? 'page' : undefined}
						title={system.name}
						onclick={() => (state.menuOpen = false)}>{system.name}</a
					>
				{:else}<p class="rail-empty">No systems yet.</p>{/each}
			</div>
			<a
				class="rail-system"
				href={resolve('/(app)/whats-new')}
				class:active={state.currentSection === 'updates'}
				aria-current={state.currentSection === 'updates' ? 'page' : undefined}
				>What's new <span class="release-badge">New</span></a
			>
			<a
				class="rail-system"
				href={resolve('/(app)/billing')}
				class:active={state.currentSection === 'billing'}
				aria-current={state.currentSection === 'billing' ? 'page' : undefined}>Your plan</a
			>
			<a
				class="rail-system"
				href={resolve('/(app)/settings')}
				class:active={state.currentSection === 'settings'}
				aria-current={state.currentSection === 'settings' ? 'page' : undefined}
				onclick={() => (state.menuOpen = false)}>Settings</a
			>
			<button
				class="install-action"
				style="color:#bdcdb0;margin-bottom:14px"
				onclick={() => window.dispatchEvent(new Event('compound:install'))}
				><Download size={14} /> Install your daily companion</button
			>
			<div class="rail-profile">
				<span class="avatar">{state.firstName.slice(0, 1)}</span>
				<div>
					<p class="profile-name">{data.profile?.name}</p>
					<p class="profile-caption">Your personal workspace</p>
				</div>
				<button onclick={state.signOut} disabled={state.signingOut} aria-label="Log out"
					><LogOut size={15} /></button
				>
			</div>
		</aside>
		<header class="topbar">
			<div class="breadcrumb">
				<button
					class="icon-btn mobile-menu"
					aria-label={state.menuOpen ? 'Close navigation' : 'Open navigation'}
					aria-expanded={state.menuOpen}
					onclick={() => (state.menuOpen = !state.menuOpen)}
					>{#if state.menuOpen}<X size={16} />{:else}<Menu size={16} />{/if}</button
				><span>Your space</span><ChevronRight size={12} /><strong>{state.sectionTitle}</strong>
			</div>
			<div class="topbar-actions">
				<span class="date-pill">{state.date}</span><ThemeToggle /><a
					class="btn small"
					href={resolve('/(app)/capture')}><Plus size={14} /> New entry</a
				>
			</div>
		</header>
		<div id="main-content" class="page-content">{@render children()}</div>
		<nav class="mobile-bottom-nav" aria-label="Quick navigation">
			<a
				href={resolve('/(app)')}
				class:active={state.currentSection === 'overview'}
				aria-current={state.currentSection === 'overview' ? 'page' : undefined}
				><LayoutDashboard size={19} />Overview</a
			><a
				href={resolve('/(app)/habits')}
				class:active={state.currentSection === 'habits' || state.currentSection === 'habit'}
				aria-current={state.currentSection === 'habits' ? 'page' : undefined}
				><Sprout size={19} />Habits</a
			><a
				class="mobile-add"
				aria-current={state.currentSection === 'capture' ? 'page' : undefined}
				href={resolve('/(app)/capture')}
				aria-label="New entry"><Plus size={22} /></a
			><a
				href={resolve('/(app)/journal')}
				class:active={state.currentSection === 'journal'}
				aria-current={state.currentSection === 'journal' ? 'page' : undefined}
				><BookOpen size={19} />Journal</a
			><button
				class="mobile-menu-action"
				aria-label="Open navigation"
				aria-expanded={state.menuOpen}
				aria-controls="app-navigation"
				onclick={() => (state.menuOpen = !state.menuOpen)}><Menu size={19} />Menu</button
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
