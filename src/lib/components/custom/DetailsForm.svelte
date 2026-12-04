<script lang="ts">
	import ActionDialog from './ActionDialog.svelte';
	let {
		label,
		name = '',
		description = '',
		feedback
	}: {
		label: string;
		name?: string;
		description?: string;
		feedback?: { message: string; fields: Record<string, FormDataEntryValue> } | null;
	} = $props();
</script>

<ActionDialog title={label} initiallyOpen={!!feedback}>
	<form method="POST" action="?/details">
		<label class="form-field"
			>Name<input
				name="name"
				required
				maxlength="120"
				value={String(feedback?.fields.name ?? name)}
			/></label
		>
		<label class="form-field"
			>Description (optional)<textarea
				name="description"
				maxlength="2000"
				rows="3"
				value={String(feedback?.fields.description ?? description)}></textarea></label
		>
		{#if feedback}<p role="alert">{feedback.message}</p>{/if}
		<button class="btn small"
			>{label.startsWith('Create') ? 'Create system' : 'Save changes'}</button
		>
	</form>
</ActionDialog>
