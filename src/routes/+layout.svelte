<script lang="ts">
	import '../app.css';
	import { asset, resolve } from '$app/paths';
	import PwaManager from '#lib/components/custom/PwaManager.svelte';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href={asset('icon.svg')} />
	<link rel="manifest" href={asset('manifest.webmanifest')} />
	<link rel="apple-touch-icon" href={asset('icons/apple-touch-icon.png')} />
	<meta name="theme-color" content="#203e30" />
	<meta name="apple-mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-status-bar-style" content="default" />
	<meta name="apple-mobile-web-app-title" content="CompoundHabits" />
</svelte:head>

<Toaster richColors closeButton />
<ModeWatcher defaultMode="light" />
<PwaManager />

{@render children()}

<footer class="page-footnote"><a href={resolve('/terms')}>Terms and Conditions</a></footer>
