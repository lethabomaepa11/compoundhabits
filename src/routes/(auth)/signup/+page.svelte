<script lang="ts">
	import AuthForm from '#lib/components/custom/AuthForm.svelte';
	let { data } = $props();
</script>

<AuthForm signup methods={data.methods} />
