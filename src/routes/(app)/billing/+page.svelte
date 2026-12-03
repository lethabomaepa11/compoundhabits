<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { Check, ArrowUpRight, LoaderCircle } from '@lucide/svelte';
	let { data } = $props();
	let busy = $state(false);
	let message = $state('');
	async function updateWaitlist(join: boolean) {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const response = await fetch('/api/billing/waitlist', {
				method: join ? 'POST' : 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				...(join ? { body: JSON.stringify({ monthlyPriceCents: 4900 }) } : {})
			});
			const result = await response.json();
			if (!response.ok)
				throw new Error(result.message || 'Could not update your waitlist preference.');
			await invalidate('app:billing');
			message = join
				? "You're on the Pro waitlist. No payment or subscription has been started."
				: 'You have left the Pro waitlist.';
		} catch (error) {
			message = error instanceof Error ? error.message : 'Please try again.';
		} finally {
			busy = false;
		}
	}
	async function action(kind: 'checkout' | 'manage' | 'verify', reference?: string) {
		if (busy) return;
		busy = true;
		message = '';
		try {
			const response = await fetch(`/api/billing/${kind}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ reference })
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Please try again shortly.');
			if (result.url) window.location.assign(result.url);
			else {
				message = 'Payment verified. Your Pro allowance is ready.';
				await invalidate('app:billing');
			}
		} catch (error) {
			message = error instanceof Error ? error.message : 'Could not connect.';
		} finally {
			busy = false;
		}
	}
	const reference = $derived(page.url.searchParams.get('reference'));
	onMount(() => {
		if (reference) void action('verify', reference);
	});
</script>

<svelte:head><title>Your plan | CompoundHabits</title></svelte:head>
<main class="release-page">
	<p class="eyebrow">Room to grow</p>
	<h1 class="serif">A little practice.<br />A plan that fits.</h1>
	{#if !data.billing.enabled}<p class="billing-notice">
			Pro is coming soon. Checkout is not open, and monthly limits are not enforced during this
			early-access period.
		</p>{:else if data.billing.testMode}<p class="billing-notice">
			Test checkout only. No real payment is collected.
		</p>{/if}
	{#if message}<p class="billing-notice" role="status">{message}</p>{/if}
	{#if busy}<p role="status">
			<LoaderCircle size={16} class="spinner" />Connecting securely...
		</p>{/if}
	{#if reference && !data.billing.pro}<button
			class="text-link"
			disabled={busy}
			onclick={() => action('verify', reference || undefined)}>Check payment again</button
		>{/if}
	<div class="plan-grid">
		<section class="release-note">
			<p class="eyebrow">Free</p>
			<h2 class="serif">R0</h2>
			<p>For finding your rhythm.</p>
			<ul>
				<li>30 new captures each calendar month</li>
				<li>Conversational clarification included</li>
				<li>Your habits, systems and journal history</li>
				<li>Installable app</li>
			</ul>
			{#if !data.billing.pro}<span class="tiny-tag">Your current plan</span>{/if}
		</section>
		<section class="release-note">
			<p class="eyebrow">Pro</p>
			<h2 class="serif">R49 <span class="plan-period">/ month</span></h2>
			<p>More space to record your everyday progress.</p>
			<ul>
				<li>300 new captures each calendar month</li>
				<li>Clarification replies do not use extra captures</li>
				<li>Everything in Free</li>
				<li>Cancel renewal through your billing page</li>
			</ul>

			{#if data.billing.pro}<span class="tiny-tag"><Check size={12} />Your current plan</span>
			{:else if !data.billing.enabled}
				<span class="tiny-tag">Coming soon</span>
				<div class="waitlist-signup">
					{#if data.waitlist.joined}<p role="status">
							<Check size={16} />You're on the Pro waitlist.
						</p>
						<button class="text-link" disabled={busy} onclick={() => updateWaitlist(false)}
							>Leave waitlist</button
						>
					{:else}<button class="btn" disabled={busy} onclick={() => updateWaitlist(true)}
							>I'm interested at R49/month <ArrowUpRight size={15} /></button
						>{/if}
					<p class="muted">
						Join the waitlist to show your interest in Pro at R49/month. No card, payment or
						subscription. You can leave at any time. Your interest is linked to your account.
					</p>
				</div>
			{:else}<button class="btn" disabled={busy} onclick={() => action('checkout')}
					>{data.billing.testMode ? 'Try test checkout' : 'Subscribe for R49/month'}<ArrowUpRight
						size={15}
					/></button
				>{/if}
		</section>
	</div>

	{#if data.waitlist.interest}
		<section class="release-note" aria-label="Private waitlist overview">
			<p class="eyebrow">Only visible to you</p>
			<h2 class="serif">Pro waitlist interest</h2>
			<div class="waitlist-counts">
				<div>
					<strong>{data.waitlist.interest.total}</strong><span>Interested at R49/month</span>
				</div>
				<div>
					<strong>{data.waitlist.interest.recent}</strong><span>Joined in the last 7 days</span>
				</div>
			</div>
			<p class="muted">
				Unique accounts currently on the list. This measures stated interest, not paid subscribers
				or guaranteed purchases. People who leave are removed from these counts.
			</p>
		</section>
	{/if}
	<section class="release-note">
		<h2 class="serif">Your subscription</h2>
		<p>
			{data.billing.enabled
				? `${data.billing.used} of ${data.billing.limit} new captures used this month.`
				: 'Your workspace is available during early access.'}
		</p>
		{#if data.billing.paidUntil}<p>
				Paid access through {new Intl.DateTimeFormat('en-ZA', {
					dateStyle: 'long',
					timeZone: 'Africa/Johannesburg'
				}).format(new Date(data.billing.paidUntil))}.
			</p>{/if}{#if data.billing.canManage}<button
				class="btn secondary"
				disabled={busy}
				onclick={() => action('manage')}>Manage or cancel subscription</button
			>{/if}
		<p class="muted">
			Pro renews monthly at R49 until cancelled. Cancellation stops future renewals; paid access
			continues through the paid period. Your journal stays readable on Free. Capture allowances
			reset on the first of each month at 00:00 UTC and do not roll over. Replies and retries of the
			same entry do not count again. Card details are entered on Paystack and are never stored by
			CompoundHabits.
		</p>
	</section>
</main>
