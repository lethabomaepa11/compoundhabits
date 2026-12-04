import { onMount } from 'svelte';

export function createPwaState() {
	const model = $state({
		deferred: null as InstallEvent | null,
		online: true,
		registration: null as ServiceWorkerRegistration | null,
		updateAvailable: false,
		installed: false,
		installing: false
	});

	type InstallEvent = Event & {
		prompt: () => Promise<void>;
		userChoice: Promise<{ outcome: string }>;
	};

	let updating = false;

	let installDialog: HTMLDialogElement;

	onMount(() => {
		model.online = navigator.onLine;
		model.installed = window.matchMedia('(display-mode: standalone)').matches;
		const connectivity = () => {
			model.online = navigator.onLine;
		};
		const beforeInstall = (event: Event) => {
			event.preventDefault();
			model.deferred = event as InstallEvent;
		};
		const didInstall = () => {
			model.installed = true;
			model.deferred = null;
			installDialog?.close();
		};
		const openInstall = () => installDialog?.showModal();
		const controllerChange = () => {
			if (updating) window.location.reload();
		};
		const detectUpdate = () => {
			model.updateAvailable = !!model.registration?.waiting;
			model.registration?.installing?.addEventListener('statechange', () => {
				model.updateAvailable = !!model.registration?.waiting;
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
				model.registration = value;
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
			model.registration?.removeEventListener('updatefound', detectUpdate);
		};
	});

	async function install() {
		if (!model.deferred || model.installing) return;
		model.installing = true;
		try {
			await model.deferred.prompt();
			const choice = await model.deferred.userChoice;
			if (choice.outcome === 'accepted') installDialog.close();
			model.deferred = null;
		} finally {
			model.installing = false;
		}
	}

	function update() {
		if (!model.registration?.waiting) return;
		updating = true;
		model.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
	}
	return {
		install,
		update,
		get deferred() {
			return model.deferred;
		},
		set deferred(value: typeof model.deferred) {
			model.deferred = value;
		},
		get online() {
			return model.online;
		},
		set online(value: typeof model.online) {
			model.online = value;
		},
		get updateAvailable() {
			return model.updateAvailable;
		},
		set updateAvailable(value: typeof model.updateAvailable) {
			model.updateAvailable = value;
		},
		get installDialog() {
			return installDialog;
		},
		set installDialog(value: typeof installDialog) {
			installDialog = value;
		},
		get installed() {
			return model.installed;
		},
		set installed(value: typeof model.installed) {
			model.installed = value;
		},
		get installing() {
			return model.installing;
		},
		set installing(value: typeof model.installing) {
			model.installing = value;
		}
	};
}
