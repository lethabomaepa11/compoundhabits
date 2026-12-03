<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Brand from '#lib/components/custom/Brand.svelte';
</script>

<svelte:head><title>A little detour · CompoundHabits</title></svelte:head>
<main style="min-height:75dvh;display:grid;place-items:center;padding:40px">
	<div style="max-width:420px">
		<Brand />
		<p class="eyebrow" style="margin-top:50px">A little detour · {page.error?.status || 500}</p>
		<h1 class="serif" style="font-size:48px;margin:15px 0">Let’s find your way back.</h1>
		<p class="muted" style="font-size:13px;line-height:1.8;margin-bottom:25px">
			{page.error?.message ||
				'Something interrupted your moment. Please try again in a little while.'}
		</p>
		<a class="btn" href={resolve('/(app)')}>Back to your space</a>
	</div>
</main>
