<script lang="ts">
	import { page } from '$app/state';
	import { asset } from '$app/paths';
	let {
		title,
		description = 'A quiet space for small actions and lasting change.',
		img
	}: { title: string; description?: string; img?: string } = $props();
	const pageTitle = $derived(`${title} · CompoundHabits`);
	const imageUrl = $derived(img || new URL(asset('icons/icon-512.png'), page.url.href).href);
</script>

<svelte:head
	><title>{pageTitle}</title><meta name="description" content={description} /><meta
		property="og:title"
		content={pageTitle}
	/><meta property="og:description" content={description} /><meta
		property="og:image"
		content={imageUrl}
	/><meta name="twitter:card" content="summary" /><meta
		name="twitter:title"
		content={pageTitle}
	/><meta name="twitter:description" content={description} /><link
		rel="canonical"
		href={page.url.origin + page.url.pathname}
	/></svelte:head
>
