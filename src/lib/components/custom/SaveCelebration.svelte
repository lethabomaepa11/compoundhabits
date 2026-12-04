<script lang="ts">
	import { Check, Sprout } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let { habit = false, children }: { habit?: boolean; children: Snippet } = $props();
	const particles = ['0deg', '60deg', '120deg', '180deg', '240deg', '300deg'];
</script>

<p class="celebration" role="status">
	<span class="badge" aria-hidden="true">
		{#if habit}<Sprout size={18} />{:else}<Check size={18} />{/if}
		{#each particles as angle (angle)}
			<span class="particle" style:--angle={angle}></span>
		{/each}
	</span>
	<span>{@render children()}</span>
</p>

<style>
	.celebration {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		margin-block: 0.75rem;
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		background: var(--accent);
		color: var(--accent-foreground);
	}

	.badge {
		position: relative;
		display: grid;
		place-items: center;
		flex: 0 0 2rem;
		height: 2rem;
		border-radius: 50%;
		background: var(--primary);
		color: var(--primary-foreground);
	}

	.particle {
		position: absolute;
		top: calc(50% - 2px);
		left: calc(50% - 2px);
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: currentColor;
		color: var(--primary);
		opacity: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		.badge {
			animation: bloom 420ms cubic-bezier(0.2, 0.8, 0.3, 1.35) both;
		}
		.particle {
			animation: burst 650ms ease-out both;
		}
	}

	@keyframes bloom {
		from {
			scale: 0.55;
			opacity: 0;
		}
		to {
			scale: 1;
			opacity: 1;
		}
	}

	@keyframes burst {
		20% {
			opacity: 1;
		}
		to {
			transform: rotate(var(--angle)) translateX(1.65rem);
			opacity: 0;
		}
	}
</style>
