<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import SystemSuggestion from '#lib/components/custom/SystemSuggestion.svelte';
	import { createSystemWizard } from '#lib/states/system-wizard.state.svelte.js';

	let { data, form } = $props();
	const wizard = createSystemWizard(() => data.habits);
	let dialog: HTMLDialogElement;
	let saving = $state(false);
</script>

<svelte:head><title>Systems · CompoundHabits</title></svelte:head>
<main class="release-page">
	<div class="page-heading">
		<h1 class="serif">Systems</h1>
		<button type="button" class="btn" onclick={() => dialog.showModal()}>Organize manually</button>
	</div>
	{#each data.systems as system (system.id)}
		<section class="panel">
			<h2>
				<a href={resolve('/(app)/systems/[systemId]', { systemId: system.id })}>{system.name}</a>
			</h2>
			{#each data.habits.filter((habit) => habit.system_id === system.id) as habit (habit.id)}
				<a class="system-row" href={resolve('/(app)/habit/[slug]', { slug: habit.id })}
					>{habit.name}</a
				>
			{:else}<p class="muted">No habits yet.</p>{/each}
		</section>
	{:else}
		<p>Group related habits around a goal.</p>
	{/each}
	{#if data.habits.length > 1}
		<details class="panel">
			<summary>Organize with AI</summary>
			<SystemSuggestion systems={data.systems} />
		</details>
	{/if}
</main>

<dialog
	bind:this={dialog}
	class="panel"
	aria-labelledby="system-wizard-heading"
	oncancel={(event) => {
		if (saving) event.preventDefault();
	}}
>
	<div class="section-heading">
		<h2 id="system-wizard-heading" class="serif">Organize habits</h2>
		<button class="text-link" type="button" disabled={saving} onclick={() => dialog.close()}
			>Close</button
		>
	</div>
	<p class="muted">Step {wizard.draft.step} of 3</p>
	{#if wizard.draft.step === 1}
		<label class="form-field"
			>System
			<select bind:value={wizard.draft.systemId}>
				<option value="">Create a new system</option>
				{#each data.systems as system (system.id)}<option value={system.id}>{system.name}</option
					>{/each}
			</select>
		</label>
		{#if !wizard.draft.systemId}
			<label class="form-field"
				>System name<input bind:value={wizard.draft.name} maxlength="120" /></label
			>
			<label class="form-field"
				>Description (optional)<textarea
					bind:value={wizard.draft.description}
					maxlength="2000"
					rows="3"></textarea></label
			>
		{/if}
		<button
			type="button"
			class="btn"
			disabled={!wizard.draft.systemId && !wizard.draft.name.trim()}
			onclick={() => (wizard.draft.step = 2)}>Continue</button
		>
	{:else if wizard.draft.step === 2}
		{#if data.habits.length}
			<fieldset>
				<legend>Add existing habits</legend>
				{#each data.habits as habit (habit.id)}
					<label class="system-row">
						<input type="checkbox" value={habit.id} bind:group={wizard.draft.selected} />
						{habit.name}
						{#if habit.system_id}<span class="muted"
								>Move from {data.systems.find((system) => system.id === habit.system_id)
									?.name}</span
							>{/if}
					</label>
				{/each}
			</fieldset>
		{/if}
		{#each wizard.draft.newHabits as habit (habit.key)}
			<fieldset>
				<legend>New habit</legend>
				<label class="form-field">Name<input bind:value={habit.name} maxlength="120" /></label>
				<label class="form-field"
					>Target<input
						type="number"
						min="1"
						max="2147483647"
						bind:value={habit.occurrences}
					/></label
				>
				<label class="form-field"
					>Period<select bind:value={habit.frequency}
						><option value="week">Per week</option><option value="month">Per month</option></select
					></label
				>
				<button type="button" class="text-link" onclick={() => wizard.removeHabit(habit.key)}
					>Remove new habit</button
				>
			</fieldset>
		{/each}
		<button
			type="button"
			class="btn secondary"
			disabled={wizard.draft.newHabits.length >= 20}
			onclick={wizard.addHabit}>Add a new habit</button
		>
		<div class="wizard-actions">
			<button type="button" class="text-link" onclick={() => (wizard.draft.step = 1)}>Back</button>
			<button type="button" class="text-link" onclick={wizard.skipHabits}>Skip for now</button>
			<button
				type="button"
				class="btn"
				disabled={!wizard.validHabits}
				onclick={() => (wizard.draft.step = 3)}>Review</button
			>
		</div>
	{:else}
		<h3>
			{data.systems.find((system) => system.id === wizard.draft.systemId)?.name ??
				wizard.draft.name}
		</h3>
		{#if wizard.draft.description}<p>{wizard.draft.description}</p>{/if}
		{#if wizard.selected.length || wizard.draft.newHabits.length}
			<ul>
				{#each wizard.selected as habit (habit.id)}
					<li>{habit.system_id ? 'Move' : 'Add'} {habit.name}</li>
				{/each}
				{#each wizard.draft.newHabits as habit (habit.key)}
					<li>Create {habit.name} · {habit.occurrences} per {habit.frequency}</li>
				{/each}
			</ul>
		{:else}
			<p>You can add habits later.</p>
		{/if}
		{#if form?.message}<p role="alert">{form.message}</p>{/if}
		<form
			method="POST"
			action="?/create"
			use:enhance={() => {
				saving = true;
				return async ({ update }) => {
					try {
						await update();
					} finally {
						saving = false;
					}
				};
			}}
		>
			<input type="hidden" name="system" value={wizard.payload} />
			<div class="wizard-actions">
				<button
					type="button"
					class="text-link"
					disabled={saving}
					onclick={() => (wizard.draft.step = 2)}>Back</button
				>
				<button type="submit" class="btn" disabled={saving}
					>{saving ? 'Saving…' : wizard.draft.systemId ? 'Save changes' : 'Create system'}</button
				>
			</div>
		</form>
	{/if}
</dialog>

<style>
	dialog {
		position: fixed;
		inset: 0;
		margin: auto;
		width: min(34rem, calc(100% - 2rem));
		max-height: 85dvh;
		overflow: auto;
		background: var(--background);
		color: var(--foreground);
	}
	dialog:not([open]) {
		display: none;
	}
	dialog::backdrop {
		background: rgb(15 30 20 / 55%);
	}
	fieldset {
		margin-block: 1rem;
	}
	.wizard-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 1rem;
		margin-top: 1rem;
	}
</style>
