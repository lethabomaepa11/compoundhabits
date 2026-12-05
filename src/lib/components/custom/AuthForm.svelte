<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowLeft, Sprout } from '@lucide/svelte';
	import Brand from './Brand.svelte';
	import GrowthArt from './GrowthArt.svelte';
	import { createAuthFormState } from '#lib/states/auth-form.state.svelte.js';
	import PhoneAccess from './PhoneAccess.svelte';
	let {
		signup = false,
		signInFailed = false,
		methods
	}: {
		signup?: boolean;
		signInFailed?: boolean;
		methods: { email: boolean; google: boolean; phone: 'sms' | 'whatsapp' | null };
	} = $props();
	const state = createAuthFormState();
	const model = state.model;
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
			{#if model.message || signInFailed}
				<p role="alert" class="auth-error">{model.message || 'Could not complete sign-in. Try again or request a new email.'}</p>
			{/if}
			{#if methods.google}
				<button type="button" class="btn secondary" disabled={model.busy} onclick={state.google}
					>Continue with Google</button
				>
			{/if}
			{#if methods.email}
				{#if model.step === 'link'}
					<p role="status">We sent a sign-in link to {model.email}. Open it to continue.</p>
					<button type="button" class="text-link" onclick={state.editEmail}
						>Use a different email</button
					>
				{:else}
					<form
						method="POST"
						aria-busy={model.busy}
						onsubmit={(event) => {
							event.preventDefault();
							if (model.step === 'code') void state.verify();
							else
								void state.send(
									(event.submitter as HTMLButtonElement | null)?.value === 'code' ? 'code' : 'link'
								);
						}}
					>
						{#if model.step === 'email'}
							{#if signup}<label class="form-field"
									>Your name <input
										bind:value={model.name}
										autocomplete="name"
										maxlength="100"
										disabled={model.busy}
									/></label
								>{/if}
							<label class="form-field"
								>Email address <input
									bind:value={model.email}
									type="email"
									autocomplete="email"
									required
									maxlength="254"
									disabled={model.busy}
								/></label
							>
							<button type="submit" class="btn" value="link" disabled={model.busy}
								>Email me a sign-in link</button
							>
							<button type="submit" class="btn secondary" value="code" disabled={model.busy}
								>Email me a code</button
							>
						{:else}
							<p role="status">Enter the code sent to {model.email}.</p>
							<label class="form-field"
								>Sign-in code <input
									bind:value={model.code}
									inputmode="numeric"
									autocomplete="one-time-code"
									pattern={'[0-9]{6}'}
									required
									disabled={model.busy}
								/></label
							>
							<button type="submit" class="btn" disabled={model.busy}>Verify code</button>
							<button
								type="button"
								class="text-link"
								disabled={model.busy}
								onclick={() => state.send('code')}>Send a new code</button
							>
							<button
								type="button"
								class="text-link"
								disabled={model.busy}
								onclick={state.editEmail}>Change email</button
							>
						{/if}
					</form>
				{/if}
			{/if}
			{#if methods.phone && !signup}<PhoneAccess channel={methods.phone} />{/if}
			{#if !methods.google && !methods.email && !methods.phone}<p role="status">
					Sign-in is temporarily unavailable.
				</p>{/if}
			<p class="auth-switch">
				{signup ? 'Already growing with us?' : 'A new beginning?'}
				<a href={signup ? resolve('/(auth)/login') : resolve('/(auth)/signup')}
					>{signup ? 'Come on in' : 'Make yourself at home'}</a
				>
			</p>
		</div>
	</main>
</div>
