<script lang="ts">
	import { onMount } from 'svelte';
	import { Download, ArrowUpRight, X, WifiOff } from '@lucide/svelte';
	type InstallEvent = Event & {
		prompt: () => Promise<void>;
		userChoice: Promise<{ outcome: string }>;
	};
	let deferred = $state<InstallEvent | null>(null);
	let online = $state(true);
	let registration = $state<ServiceWorkerRegistration | null>(null);
	let updateAvailable = $state(false);
	let updating = false;
	let installDialog: HTMLDialogElement;
	let installed = $state(false);
	let installing = $state(false);
	onMount(() => {
		online = navigator.onLine;
		installed = window.matchMedia('(display-mode: standalone)').matches;
		const connectivity = () => {
			online = navigator.onLine;
		};
		const beforeInstall = (event: Event) => {
			event.preventDefault();
			deferred = event as InstallEvent;
		};
		const didInstall = () => {
			installed = true;
			deferred = null;
			installDialog?.close();
		};
		const openInstall = () => installDialog?.showModal();
		const controllerChange = () => {
			if (updating) window.location.reload();
		};
		const detectUpdate = () => {
			updateAvailable = !!registration?.waiting;
			registration?.installing?.addEventListener('statechange', () => {
				updateAvailable = !!registration?.waiting;
			});
		};
		window.addEventListener('online', connectivity);
		window.addEventListener('offline', connectivity);
		window.addEventListener('beforeinstallprompt', beforeInstall);
		window.addEventListener('appinstalled', didInstall);
		window.addEventListener('compound:install', openInstall);
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker.addEventListener('controllerchange', controllerChange);
			void navigator.serviceWorker.ready.then((value) => {
				registration = value;
				detectUpdate();
				value.addEventListener('updatefound', detectUpdate);
			});
		}
		return () => {
			window.removeEventListener('online', connectivity);
			window.removeEventListener('offline', connectivity);
			window.removeEventListener('beforeinstallprompt', beforeInstall);
			window.removeEventListener('appinstalled', didInstall);
			window.removeEventListener('compound:install', openInstall);
			if ('serviceWorker' in navigator)
				navigator.serviceWorker.removeEventListener('controllerchange', controllerChange);
			registration?.removeEventListener('updatefound', detectUpdate);
		};
	});
	async function install() {
		if (!deferred || installing) return;
		installing = true;
		try {
			await deferred.prompt();
			const choice = await deferred.userChoice;
			if (choice.outcome === 'accepted') installDialog.close();
			deferred = null;
		} finally {
			installing = false;
		}
	}
	function update() {
		if (!registration?.waiting) return;
		updating = true;
		registration.waiting.postMessage({ type: 'SKIP_WAITING' });
	}
</script>

{#if !online}<div class="connection-banner" role="status">
		<WifiOff size={12} style="display:inline;margin-right:6px" />You’re offline. Keep your thoughts
		here; review and save when you reconnect.
	</div>{/if}
{#if updateAvailable}<div class="pwa-toast" role="status">
		<p>A fresh version is ready. Your unfinished words are kept on this device.</p>
		<div style="display:flex;gap:8px">
			<button class="btn small" onclick={update}
				>Refresh your space <ArrowUpRight size={13} /></button
			><button class="btn ghost small" onclick={() => (updateAvailable = false)}>Later</button>
		</div>
	</div>{/if}
<dialog
	bind:this={installDialog}
	style="padding:28px;border:1px solid var(--border);border-radius:16px;background:var(--paper);color:var(--foreground);max-width:380px;width:calc(100% - 40px);margin:auto;box-shadow:0 30px 100px #203e3033"
>
	<div style="display:flex;justify-content:space-between;align-items:center">
		<Download size={23} /><button
			class="icon-btn"
			aria-label="Close installation information"
			onclick={() => installDialog.close()}><X size={14} /></button
		>
	</div>
	<h2 class="serif" style="font-size:35px;margin:20px 0 12px">A little closer to you.</h2>
	{#if installed}<p style="font-size:12px;line-height:1.8">
			You’re already at home. CompoundHabits is installed on this device.
		</p>{:else if deferred}<p style="font-size:12px;line-height:1.8;margin-bottom:22px">
			Keep your habits one tap away. Add CompoundHabits to your home screen for a little space of
			your own.
		</p>
		<button class="btn" onclick={install} disabled={installing}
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
