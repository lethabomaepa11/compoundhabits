<script lang="ts">
	let { label, name = '', description = '', feedback }:
		{ label: string; name?: string; description?: string; feedback?: {message: string; fields: Record<string, FormDataEntryValue>} | null } = $props();
</script>
<details class="panel" open={!!feedback}>
	<summary>{label}</summary>
	<form method="POST" action="?/details">
		<label class="form-field">Name<input name="name" required maxlength="120" value={String(feedback?.fields.name ?? name)} /></label>
		<label class="form-field">Description (optional)<textarea name="description" maxlength="2000" rows="3" value={String(feedback?.fields.description ?? description)}></textarea></label>
		{#if feedback}<p role="alert">{feedback.message}</p>{/if}
		<button class="btn small">{label.startsWith('Create') ? 'Create system' : 'Save changes'}</button>
	</form>
</details>
