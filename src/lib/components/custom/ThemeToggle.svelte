<script lang="ts">
	import { mode, toggleMode } from 'mode-watcher';
	import { Moon, Sun } from '@lucide/svelte';
</script>

<button
	class="icon-btn"
	onclick={toggleMode}
	aria-label={mode.current === 'dark' ? 'Use light appearance' : 'Use dark appearance'}
	>{#if mode.current === 'dark'}<Sun size={15} />{:else}<Moon size={15} />{/if}</button
>
