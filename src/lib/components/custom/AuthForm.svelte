<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowRight, ArrowLeft, Eye, EyeOff, LoaderCircle, Sprout } from '@lucide/svelte';
	import Brand from './Brand.svelte';
	import GrowthArt from './GrowthArt.svelte';
	import { createAuthFormState } from '#lib/states/auth-form.state.svelte.js';
	let { signup = false, error = '' }: { signup?: boolean; error?: string } = $props();
	const state = createAuthFormState(() => ({ signup }));
</script>

<svelte:head
	><title>{signup ? 'Your next chapter' : 'Welcome back'} · CompoundHabits</title><meta
		name="description"
		content="Your personal space for small actions and lasting change."
	/></svelte:head
>
<div class="auth-shell">
	<aside class="auth-story">
		<a href={resolve('/(app)')} aria-label="CompoundHabits home"><Brand /></a>
		<div class="auth-story-text">
			<p class="eyebrow" style="color:#b5c99e;margin-bottom:23px">Small actions. Lasting change.</p>
			<h2>A little more<br />intention.<br />A little more <em>you.</em></h2>
			<p>
				A quiet place for your big intentions, everyday habits, and all the little wins in between.
			</p>
		</div>
		<GrowthArt large />
		<p class="auth-story-footer">
			<Sprout size={14} />There’s no perfect day to begin. Just today.
		</p>
	</aside>
	<main class="auth-main">
		<a class="auth-back" href={resolve('/(app)')}><ArrowLeft size={13} />Back to home</a>
		<div class="auth-form">
			<a class="auth-mobile-brand" href={resolve('/(app)')} aria-label="CompoundHabits home"
				><Brand /></a
			>
			<p class="eyebrow">{signup ? 'Plant a little possibility' : 'Your space is waiting'}</p>
			<h1>{signup ? 'A fresh beginning.' : 'Welcome back.'}</h1>
			<p class="auth-description">
				{signup
					? 'Make a little room for the habits that matter to you.'
					: 'A new day. A few small steps. Pick up where you left off.'}
			</p>
			<form method="POST" onsubmit={state.submit} aria-busy={state.busy}>
				{#if state.message || error}<p role="alert" class="auth-error">
						{state.message || error}
					</p>{/if}{#if signup}<div class="form-field">
						<label for="auth-name">What should we call you?</label><input
							id="auth-name"
							name="name"
							bind:value={state.name}
							required
							minlength={2}
							maxlength={100}
							autocomplete="name"
							placeholder="Your name"
							disabled={state.busy}
						/>
					</div>{/if}
				<div class="form-field">
					<label for="auth-email">Email address</label><input
						id="auth-email"
						name="email"
						type="email"
						bind:value={state.email}
						required
						maxlength={254}
						autocomplete="email"
						placeholder="you@example.com"
						disabled={state.busy}
					/>
				</div>
				<div class="form-field">
					<label for="auth-password">{signup ? 'Create a password' : 'Password'}</label>
					<div class="password-wrap">
						<input
							id="auth-password"
							name="password"
							type={state.showPassword ? 'text' : 'password'}
							bind:value={state.password}
							required
							minlength={signup ? 8 : 1}
							maxlength={128}
							autocomplete={signup ? 'new-password' : 'current-password'}
							placeholder={signup ? 'At least 8 characters' : 'Your password'}
							disabled={state.busy}
						/><button
							type="button"
							aria-label={state.showPassword ? 'Hide password' : 'Show password'}
							aria-pressed={state.showPassword}
							onclick={() => (state.showPassword = !state.showPassword)}
							>{#if state.showPassword}<EyeOff size={16} />{:else}<Eye size={16} />{/if}</button
						>
					</div>
				</div>
				<button type="submit" class="btn" disabled={state.busy}
					>{#if state.busy}<LoaderCircle size={15} class="spinner" />Making a little space…{:else}{signup
							? 'Let’s begin'
							: 'Back to my space'}<ArrowRight size={15} />{/if}</button
				>
			</form>
			<p class="auth-switch">
				{signup ? 'Already growing with us?' : 'A new beginning?'}
				<a href={signup ? resolve('/(auth)/login') : resolve('/(auth)/signup')}
					>{signup ? 'Come on in' : 'Make yourself at home'}</a
				>
			</p>
		</div>
	</main>
</div>
