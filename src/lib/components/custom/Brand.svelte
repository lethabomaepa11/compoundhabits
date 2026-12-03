<script lang="ts">
	let { compact = false }: { compact?: boolean } = $props();
</script>

<span class="brand-lockup"
	><span class="brand-mark" aria-hidden="true"
		><svg viewBox="0 0 32 32" fill="none"
			><path
				d="M7 24V17M16 24V11M25 24V5"
				stroke="currentColor"
				stroke-width="5"
				stroke-linecap="round"
			/></svg
		></span
	>{#if !compact}<span
			>compound<span class="brand-light">habits</span><span class="brand-period">.</span></span
		>{/if}</span
>
