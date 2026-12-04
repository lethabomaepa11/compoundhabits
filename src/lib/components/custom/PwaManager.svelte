<script lang="ts">
	import { Download, ArrowUpRight, X, WifiOff } from '@lucide/svelte';
	import { createPwaState } from '#lib/states/pwa.state.svelte.js';

	const state = createPwaState();
</script>

{#if !state.online}<div class="connection-banner" role="status">
		<WifiOff size={12} style="display:inline;margin-right:6px" />You’re offline. Keep your thoughts
		here; review and save when you reconnect.
	</div>{/if}
{#if state.updateAvailable}<div class="pwa-toast" role="status">
		<p>A fresh version is ready. Your unfinished words are kept on this device.</p>
		<div style="display:flex;gap:8px">
			<button class="btn small" onclick={state.update}
				>Refresh your space <ArrowUpRight size={13} /></button
			><button class="btn ghost small" onclick={() => (state.updateAvailable = false)}>Later</button
			>
		</div>
	</div>{/if}
<dialog
	bind:this={state.installDialog}
	style="padding:28px;border:1px solid var(--border);border-radius:16px;background:var(--paper);color:var(--foreground);max-width:380px;width:calc(100% - 40px);margin:auto;box-shadow:0 30px 100px #203e3033"
>
	<div style="display:flex;justify-content:space-between;align-items:center">
		<Download size={23} /><button
			class="icon-btn"
			aria-label="Close installation information"
			onclick={() => state.installDialog.close()}><X size={14} /></button
		>
	</div>
	<h2 class="serif" style="font-size:35px;margin:20px 0 12px">A little closer to you.</h2>
	{#if state.installed}<p style="font-size:12px;line-height:1.8">
			You’re already at home. CompoundHabits is installed on this device.
		</p>{:else if state.deferred}<p style="font-size:12px;line-height:1.8;margin-bottom:22px">
			Keep your habits one tap away. Add CompoundHabits to your home screen for a little space of
			your own.
		</p>
		<button class="btn" onclick={state.install} disabled={state.installing}
			>Install CompoundHabits <Download size={14} /></button
		>{:else}<p style="font-size:12px;line-height:1.9">
			On iPhone or iPad, open this page in Safari, tap <strong>Share</strong>, then
			<strong>Add to Home Screen</strong>.<br /><br />On other devices, look for
			<strong>Install app</strong> in your browser menu. Installation is available on HTTPS or localhost.
		</p>{/if}
</dialog>

<style>
	dialog::backdrop {
		background: #10291f66;
		backdrop-filter: blur(5px);
	}
</style>
