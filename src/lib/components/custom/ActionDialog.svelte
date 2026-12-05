<script lang="ts">
	import { X } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		title,
		initiallyOpen = false,
		children
	}: {
		title: string;
		initiallyOpen?: boolean;
		children: Snippet;
	} = $props();
	const id = $props.id();
	let dialog: HTMLDialogElement;

	$effect(() => {
		if (initiallyOpen && dialog && !dialog.open) dialog.showModal();
	});
</script>

<button type="button" class="btn secondary small" onclick={() => dialog.showModal()}>{title}</button
>
<dialog bind:this={dialog} class="sheet-dialog" aria-labelledby={id}>
	<header class="section-heading">
		<h2 {id} class="serif">{title}</h2>
		<button type="button" class="icon-btn" aria-label="Close dialog" onclick={() => dialog.close()}>
			<X size={20} />
		</button>
	</header>
	{@render children()}
</dialog>
