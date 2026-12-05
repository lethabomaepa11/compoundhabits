<script lang="ts">
	import { Check, Sprout } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		habit = false,
		setback = false,
		children
	}: { habit?: boolean; setback?: boolean; children: Snippet } = $props();
	const ribbons = Array.from({ length: 24 }, (_, index) => ({
		angle: (index * 360) / 24,
		distance: 64 + ((index * 31) % 110),
		delay: 380 + (index % 5) * 37,
		color: ['#f4ce6a', '#bfe39b', '#faf3ce', '#eb9e7e'][index % 4]
	}));
</script>

<div class="celebration" class:habit class:setback role="status">
	<div class="scene" aria-hidden="true">
		<div class="halo"></div>
		<div class="ripple"></div>
		{#if setback}
			<div class="medal"><Sprout size={36} /></div>
		{:else if habit}
			<div class="plant">
				<span class="soil"></span>
				<span class="stem"></span>
				<span class="leaf leaf-left"></span>
				<span class="leaf leaf-right"></span>
				<span class="leaf leaf-top"></span>
			</div>
		{:else}
			<div class="medal"><Check size={48} strokeWidth={3} /></div>
		{/if}
		{#if !setback}{#each ribbons as ribbon (ribbon.angle)}
				<span
					class="ribbon"
					style:--angle={ribbon.angle + 'deg'}
					style:--distance={ribbon.distance + 'px'}
					style:--delay={ribbon.delay + 'ms'}
					style:--ribbon-color={ribbon.color}
				></span>
			{/each}{/if}
	</div>
	<p class="receipt">{@render children()}</p>
</div>

<style>
	.celebration {
		position: relative;
		display: grid;
		justify-items: center;
		overflow: hidden;
		isolation: isolate;
		padding: 0.6rem 0.9rem 1rem;
		margin-block: 0.75rem;
		border: 1px solid #688867;
		border-radius: 1.1rem;
		background: radial-gradient(ellipse at 50% 12%, #52754b, #183626 72%);
		color: #fff8df;
		text-align: center;
	}

	.setback .ripple {
		display: none;
	}
	.setback .medal {
		background: #e8efd0;
		border-color: #c6d7a6;
	}

	.habit {
		background: radial-gradient(ellipse at 50% 12%, #638248, #203d29 74%);
	}

	.scene {
		position: relative;
		display: grid;
		width: min(100%, 23rem);
		height: 8.5rem;
		place-items: center;
	}

	.halo,
	.ripple {
		grid-area: 1 / 1;
		width: 7rem;
		aspect-ratio: 1;
		border-radius: 50%;
		pointer-events: none;
	}

	.halo {
		background: radial-gradient(circle, #e4ee9e55, transparent 70%);
	}

	.ripple {
		border: 1px solid #e4ee9ea8;
		opacity: 0;
	}

	.medal {
		z-index: 1;
		grid-area: 1 / 1;
		display: grid;
		place-items: center;
		width: 5.2rem;
		aspect-ratio: 1;
		border: 3px solid #fff1ad;
		border-radius: 50%;
		background: linear-gradient(145deg, #fff0ae, #e5b54d);
		color: #254326;
		box-shadow:
			0 0 32px #f4ce6a55,
			inset 0 0 0 5px #7d63262b;
	}

	.plant {
		position: relative;
		z-index: 1;
		grid-area: 1 / 1;
		width: 7rem;
		height: 7rem;
	}

	.plant span {
		position: absolute;
		display: block;
	}

	.soil {
		left: 22%;
		right: 22%;
		bottom: 5%;
		height: 0.65rem;
		border-radius: 50%;
		background: #e1b569;
	}

	.stem {
		left: calc(50% - 3px);
		bottom: 10%;
		width: 6px;
		height: 70%;
		border-radius: 100% 100% 30% 30%;
		background: #d9eca4;
		transform-origin: bottom;
	}

	.leaf {
		width: 2.65rem;
		height: 1.6rem;
		background: linear-gradient(145deg, #eff5b6, #99c66d);
		box-shadow: inset 0 -3px #486d393d;
	}

	.leaf-left {
		right: 50%;
		bottom: 38%;
		border-radius: 12% 90% 15% 90%;
		transform: rotate(20deg);
		transform-origin: right;
	}

	.leaf-right,
	.leaf-top {
		left: 50%;
		border-radius: 90% 12% 90% 15%;
		transform-origin: left;
	}

	.leaf-right {
		bottom: 49%;
		transform: rotate(-23deg);
	}
	.leaf-top {
		bottom: 70%;
		transform: rotate(-49deg) scale(0.8);
	}

	.ribbon {
		position: absolute;
		z-index: 2;
		left: 50%;
		top: 50%;
		width: 0.42rem;
		height: 0.7rem;
		border-radius: 2px;
		background: var(--ribbon-color);
		opacity: 0;
		pointer-events: none;
	}

	.receipt {
		margin: 0;
		font-size: 1rem;
		font-weight: 650;
		line-height: 1.4;
	}

	@media (prefers-reduced-motion: no-preference) {
		.celebration {
			animation: arrive 340ms ease-out both;
		}
		.medal {
			animation: medal 670ms cubic-bezier(0.2, 0.7, 0.25, 1.25) both;
		}
		.stem {
			animation: grow 500ms ease-out both;
		}
		.leaf {
			animation: unfold 390ms cubic-bezier(0.18, 0.8, 0.3, 1.3) both;
		}
		.leaf-left {
			animation-delay: 160ms;
		}
		.leaf-right {
			animation-delay: 270ms;
		}
		.leaf-top {
			animation-delay: 380ms;
		}
		.ribbon {
			animation: scatter 900ms var(--delay) cubic-bezier(0.12, 0.7, 0.35, 1) both;
		}
		.ripple {
			animation: ripple 820ms 340ms ease-out both;
		}
	}

	@keyframes arrive {
		from {
			opacity: 0;
			translate: 0 8px;
		}
	}

	@keyframes medal {
		from {
			scale: 0.35;
			rotate: -20deg;
			opacity: 0;
		}
		70% {
			rotate: 5deg;
		}
	}

	@keyframes grow {
		from {
			scale: 1 0;
		}
	}

	@keyframes unfold {
		from {
			scale: 0;
			opacity: 0;
		}
	}

	@keyframes scatter {
		0% {
			transform: rotate(var(--angle)) translateX(22px) rotate(0);
			opacity: 0;
		}
		18% {
			opacity: 1;
		}
		70% {
			opacity: 0.9;
		}
		100% {
			transform: rotate(var(--angle)) translateX(var(--distance)) rotate(230deg);
			opacity: 0;
		}
	}

	@keyframes ripple {
		from {
			scale: 0.6;
			opacity: 0.85;
		}
		to {
			scale: 2.35;
			opacity: 0;
		}
	}
</style>
