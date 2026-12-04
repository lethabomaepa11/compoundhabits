<script lang="ts">
	import AuthForm from '#lib/components/custom/AuthForm.svelte';
	let { form } = $props();
</script>

<AuthForm signup error={form?.message} />
