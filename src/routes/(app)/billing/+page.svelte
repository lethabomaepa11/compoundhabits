<script lang="ts">
	import { Check, ArrowUpRight, LoaderCircle } from '@lucide/svelte';
	import { createBillingState } from '#lib/states/billing.state.svelte.js';
	let { data, form } = $props();
	const state = createBillingState();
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
	{#if state.message || form?.message}<p class="billing-notice" role="status">
			{state.message || form?.message}
		</p>{/if}
	{#if state.busy}<p role="status">
			<LoaderCircle size={16} class="spinner" />Connecting securely...
		</p>{/if}
	{#if state.reference && !data.billing.pro}<form method="POST" action="?/verify">
			<input type="hidden" name="reference" value={state.reference} /><button
				class="text-link"
				disabled={state.busy}>Check payment again</button
			>
		</form>{/if}
	<div class="plan-grid">
		<section class="release-note">
			<p class="eyebrow">Free</p>
			<h2 class="serif">R0</h2>
			<p>For finding your rhythm.</p>
			<ul>
				<li>Unlimited manual tracking</li>
				<li>Seven days of AI access for new accounts</li>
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
				<li>Up to 300 AI captures each calendar month</li>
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
						<form method="POST" action="?/leave">
							<button class="text-link" disabled={state.busy}>Leave waitlist</button>
						</form>
					{:else}<form method="POST" action="?/join">
							<button class="btn" disabled={state.busy}
								>I'm interested at R49/month <ArrowUpRight size={15} /></button
							>
						</form>{/if}
					<p class="muted">
						Join the waitlist to show your interest in Pro at R49/month. No card, payment or
						subscription. You can leave at any time. Your interest is linked to your account.
					</p>
				</div>
			{:else}<form method="POST" action="?/checkout">
					<button class="btn" disabled={state.busy}
						>{data.billing.testMode ? 'Try test checkout' : 'Subscribe for R49/month'}<ArrowUpRight
							size={15}
						/></button
					>
				</form>{/if}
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
			</p>{/if}{#if data.billing.canManage}<form method="POST" action="?/manage">
				<button class="btn secondary" disabled={state.busy}>Manage or cancel subscription</button>
			</form>{/if}
		<p class="muted">
			Pro renews monthly at R49 until cancelled. Cancellation stops future renewals; paid access
			continues through the paid period. Your journal stays readable on Free. Capture allowances
			reset on the first of each month at 00:00 UTC and do not roll over. Replies and retries of the
			same entry do not count again. Card details are entered on Paystack and are never stored by
			CompoundHabits.
		</p>
	</section>
</main>
