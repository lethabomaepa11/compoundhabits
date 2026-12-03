<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowUpRight, MessageCircle } from '@lucide/svelte';
</script>

<svelte:head
	><title>What's new ? CompoundHabits</title><meta
		name="description"
		content="The latest improvements to CompoundHabits. A habit journal that helps you keep going."
	/></svelte:head
>
<main class="release-page">
	<p class="eyebrow">Notes from CompoundHabits</p>
	<h1 class="serif">Small updates.<br />More room for real life.</h1>
	<article class="release-note">
		<p class="eyebrow"><time datetime="2026-11-05">5 November 2026</time> | Pro waitlist</p>
		<h2 class="serif">More room to grow, coming soon.</h2>
		<p>
			Pro is planned at R49/month with 300 new captures. You can now join the waitlist to show your
			interest, with no payment or subscription. Change your mind? Leave any time from Your plan.
		</p>
		<a class="text-link" href={resolve('/(app)/billing')}
			>See Pro and join the waitlist <ArrowUpRight size={14} /></a
		>
	</article>
	<article class="release-note">
		<p class="eyebrow">
			<time datetime="2026-11-05">5 November 2026</time> ? Capture conversations
		</p>
		<h2 class="serif">A question is better than a guess.</h2>
		<p>
			You shouldn't have to write the perfect entry. Capture now lets you answer a follow-up
			question without starting over. It keeps your earlier words and brings the details together
			for your review.
		</p>
		<div class="release-example" aria-label="Example capture conversation">
			<p><strong>You</strong><br />I walked for 20 minutes.</p>
			<p><strong>CompoundHabits</strong><br />When did you take that walk?</p>
			<p><strong>You</strong><br />Yesterday.</p>
			<p class="muted">Next: review the date, duration and habit, then save.</p>
		</div>
		<h3>What changed</h3>
		<ul>
			<li>Reply directly when an entry needs clarification.</li>
			<li>Uncertain interpretations ask a question instead of offering a guess to save.</li>
			<li>Missing dates are clarified; optional details such as duration can stay optional.</li>
			<li>Your original words remain available, and nothing is logged until you confirm.</li>
		</ul>
		<a class="btn" href={resolve('/(app)/capture')}
			><MessageCircle size={16} />Try a conversation<ArrowUpRight size={16} /></a
		>
	</article>
	<section class="release-note">
		<h2 class="serif">Built for keeping going.</h2>
		<p>
			Tracking should help you notice progress, not become another chore. Your logged actions still
			count after a quiet week. A blank day doesn't tell us whether you missed a habit or simply
			didn't log it.
		</p>
		<p class="muted">
			We are exploring quicker repeat entries and flexible weekly intentions next. They are ideas in
			progress, not features available yet.
		</p>
	</section>
</main>
