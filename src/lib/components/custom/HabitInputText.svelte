<script lang="ts">
	import { resolve } from '$app/paths';
	import { ArrowUpRight, Check, LoaderCircle, Pencil, WifiOff, ShieldCheck } from '@lucide/svelte';
	import { createCaptureState } from '#lib/states/capture.state.svelte.js';
	import SaveCelebration from './SaveCelebration.svelte';
	import ReviewPlannedTask from './ReviewPlannedTask.svelte';
	import ProductFeedback from './ProductFeedback.svelte';
	let { userId = '', expanded = false }: { userId?: string; expanded?: boolean } = $props();
	const itemLabels = {
		completed: 'Completed',
		setback: 'Setback',
		habit: 'Habit idea',
		plan: 'Future plan'
	};
	const capture = createCaptureState(() => ({ userId, expanded }));
	let confirmingCancel = $state(false);
	const canSave = $derived(
		!capture.busy &&
			capture.online &&
			capture.validTarget &&
			(capture.preview?.proposal.type !== 'activity' ||
				(!!capture.selectedHabit &&
					(capture.selectedHabit !== '__new__' || !!capture.newHabitName.trim())))
	);
</script>

<section id="capture" aria-label="Add an entry" aria-busy={capture.busy} class:expanded>
	{#if capture.savedMessage}
		{#if capture.savedSetback}
			<SaveCelebration setback>
				<strong>{capture.savedMessage}</strong>
				{capture.savedAdvice || 'What is one small change that could make it easier next time?'}
				{#if capture.savedHabitId}
					<a
						href={resolve('/(app)/habit/[slug]', { slug: capture.savedHabitId }) +
							(capture.needsReflection ? '#setback-reflection' : '')}
						>{capture.needsReflection ? 'Reflect and find a smaller step' : 'Open habit'}</a
					>
				{/if}
			</SaveCelebration>
		{:else}
			<SaveCelebration habit={capture.savedHabit}
				>{capture.savedMessage} You can add another entry below.</SaveCelebration
			>
		{/if}
	{/if}
	<div class="capture-card">
		{#if confirmingCancel}
			<div class="capture-preview" role="group" aria-label="Discard draft">
				<p>
					{capture.reflectionSavedCount ? 'Discard the remaining items?' : 'Discard this draft?'}
				</p>
				<div class="draft-actions">
					<button
						type="button"
						class="btn secondary small"
						onclick={() => (confirmingCancel = false)}>Keep editing</button
					>
					<button
						type="button"
						class="btn small"
						onclick={() => {
							capture.cancelDraft();
							confirmingCancel = false;
						}}>Discard draft</button
					>
				</div>
			</div>
		{:else}
			{#if capture.reviewingItem >= 0 && !capture.autoSaving}
				<div class="draft-actions">
					<button
						type="button"
						class="text-link"
						disabled={capture.busy}
						onclick={capture.returnToReflection}>Back to reflection</button
					>
					<button type="button" class="text-link" disabled={capture.busy} onclick={capture.skipItem}
						>Skip this item</button
					>
				</div>
			{/if}
			{#if capture.autoSaving}
				<p class="capture-preview" role="status">Saving entries and habits…</p>
			{:else if capture.preview}
				<div class="capture-preview" aria-live="polite">
					<p class="eyebrow">{capture.labels[capture.preview.proposal.type]}</p>
					<h2 class="preview-title">
						{capture.preview.proposal.name ||
							(capture.preview.proposal.type === 'activity'
								? 'Review this activity'
								: 'One small thing at a time.')}
					</h2>
					<blockquote class="preview-original">{capture.inputText}</blockquote>
					<p class="preview-message">{capture.preview.proposal.message}</p>
					{#if capture.preview.proposal.type === 'clarify'}
						<form class="capture-conversation" onsubmit={capture.reply}>
							<label for="capture-reply">Your reply</label>
							<textarea
								id="capture-reply"
								bind:this={capture.replyElement}
								bind:value={capture.replyText}
								oninput={() => (capture.replyRequestId = '')}
								disabled={capture.busy}
								maxlength={2000}
								rows={3}
								placeholder="Tell me a little more..."
								onkeydown={(event) => {
									if ((event.metaKey || event.ctrlKey) && event.key === 'Enter')
										void capture.reply(event);
								}}></textarea>
							<div class="conversation-actions">
								<span class="muted">Nothing is logged until you review and save.</span><button
									class="btn small"
									type="submit"
									disabled={capture.busy || !capture.online || !capture.replyText.trim()}
									>{#if capture.busy}<LoaderCircle size={14} class="spinner" />Reading your reply{:else}Continue
										<ArrowUpRight size={14} />{/if}</button
								>
							</div>
						</form>
					{/if}
					{#if capture.preview.proposal.description}<p class="preview-message muted">
							{capture.preview.proposal.description}
						</p>{/if}
					{#if capture.preview.proposal.type === 'activity'}
						<div class="form-field">
							<label for="entry-habit"
								>{capture.outcome === 'missed'
									? 'Which habit was this setback for?'
									: 'Where does this little win belong?'}</label
							><select id="entry-habit" bind:value={capture.selectedHabit} disabled={capture.busy}
								><option value="">Choose a habit</option
								>{#each capture.preview.habits as habit (habit.id)}<option value={habit.id}
										>{habit.name}</option
									>{/each}<option value="__new__">+ Give it a new habit</option></select
							>
						</div>
						{#if capture.selectedHabit === '__new__'}<div class="form-field">
								<label for="new-habit-name">What would you like to call it?</label><input
									id="new-habit-name"
									bind:value={capture.newHabitName}
									disabled={capture.busy}
									maxlength={120}
									placeholder="Reading, morning walks, a little movement…"
								/>
							</div>{/if}
						<label class="form-field"
							>Outcome
							<select bind:value={capture.outcome}>
								<option value="completed">Completed</option>
								<option value="missed">Setback</option>
							</select>
						</label>
						<div class="preview-details">
							<span>{capture.preview.proposal.occurredOn}</span
							>{#if capture.preview.proposal.quantity !== null}<span
									>{capture.preview.proposal.quantity} {capture.preview.proposal.unit || ''}</span
								>{/if}
						</div>
					{:else if capture.preview.proposal.type === 'habit'}<div class="preview-details">
							<span
								>{capture.preview.systems.find(
									(system) => system.id === capture.preview?.proposal.systemId
								)?.name || 'Your personal habits'}</span
							>
						</div>{/if}
					{#if capture.needsTarget}
						<label class="form-field"
							>How many times?<input
								type="number"
								min="1"
								max="2147483647"
								step="1"
								bind:value={capture.target.occurrences}
							/></label
						>
						<label class="form-field"
							>Period<select bind:value={capture.target.frequency}
								><option value="week">Per week</option><option value="month">Per month</option
								></select
							></label
						>
					{/if}
				</div>
				<div class="capture-bottom">
					<button
						class="text-link"
						style="border:0;background:none"
						onclick={capture.editWords}
						disabled={capture.busy}><Pencil size={12} />Edit your words</button
					>{#if capture.preview.proposal.type !== 'clarify'}<button
							class="btn small"
							class:secondary={capture.hasNextReview}
							onclick={() => capture.save()}
							disabled={!canSave}
							>{#if capture.busy}<LoaderCircle size={13} class="spinner" />Saving your moment…{:else}Looks
								right. Save it <Check size={14} />{/if}</button
						>{#if capture.hasNextReview}
							<button
								type="button"
								class="btn small"
								disabled={!canSave}
								onclick={capture.saveAndReviewNext}>Save and review next item</button
							>
						{/if}{/if}
				</div>
				{#if userId && capture.preview.proposal.type !== 'clarify' && capture.reviewingItem < 0}
					{#key capture.preview.entryId}<ProductFeedback
							context="review"
							reviewId={capture.preview.entryId}
						/>{/key}
				{/if}
			{:else if capture.reflectionItems.length && capture.reviewingItem < 0}
				<section class="capture-preview" aria-label="Reflection breakdown">
					<h2 class="preview-title">Review your reflection</h2>
					<p>{capture.reflectionSavedCount} saved · {capture.reflectionItems.length} remaining</p>
					{#if capture.reflectionItems.some((item) => item.kind !== 'plan')}
						<button
							type="button"
							class="btn small"
							disabled={capture.busy || !capture.online}
							onclick={capture.saveAll}>Save all</button
						>
						<p class="muted">
							Saves clear entries and habit ideas. New habits start at once a week.
						</p>
					{/if}
					<ul>
						{#each capture.reflectionItems as item, index (item.requestId)}
							<li class="system-row">
								<div>
									<strong>{itemLabels[item.kind]}</strong>
									<p>{item.text}</p>
								</div>
								{#if item.kind === 'plan'}
									<ReviewPlannedTask
										id={item.requestId}
										text={item.text}
										onSaved={() => capture.planSaved(item.requestId)}
									/>
								{:else}
									<button
										type="button"
										class="btn secondary small"
										disabled={capture.busy}
										onclick={() => capture.reviewItem(index)}>Review</button
									>
								{/if}
							</li>
						{/each}
					</ul>
					<button
						type="button"
						class="text-link"
						disabled={capture.busy}
						onclick={capture.editReflection}
						>{capture.reflectionSavedCount ? 'Edit remaining items' : 'Edit reflection'}</button
					>
					{#if userId && capture.reflectionId}
						{#key capture.reflectionId}<ProductFeedback
								context="review"
								reviewId={capture.reflectionId}
							/>{/key}
					{/if}
				</section>
			{:else}
				<form onsubmit={capture.submit}>
					<textarea
						bind:this={capture.inputElement}
						bind:value={capture.inputText}
						oninput={capture.resetPreview}
						onkeydown={(event) => {
							if ((event.metaKey || event.ctrlKey) && event.key === 'Enter')
								void capture.submit(event);
						}}
						disabled={capture.busy}
						maxlength={2000}
						class="capture-input"
						aria-label="Your intention or activity"
						placeholder="What’s one small thing you did, or want to do?"
						rows={expanded ? 5 : 2}></textarea>
					<label class="auto-mode">
						<input type="checkbox" bind:checked={capture.autoMode} disabled={capture.busy} />
						<span
							><strong>Auto-save</strong>
							<small
								>Save clear entries and habit ideas automatically. New habits start at once a week.</small
							></span
						>
					</label>
					<div class="capture-bottom">
						<span class="capture-hint" aria-live="polite"
							>{#if capture.busy}Finding a place for your words…{:else if !capture.online}<WifiOff
									size={12}
									style="display:inline;margin-right:4px"
								/>Offline. Keep writing; review when you reconnect.{:else}<ShieldCheck
									size={11}
									style="display:inline;margin-right:4px"
								/>{capture.autoMode
									? 'Anything unclear stays ready for review.'
									: 'Your words. You review before saving.'} <kbd>⌘ / Ctrl ↵</kbd>{/if}</span
						><button
							type="submit"
							class="btn small"
							disabled={capture.busy || !capture.online || capture.inputText.trim().length < 4}
							>{#if capture.busy}<LoaderCircle size={14} class="spinner" />One moment{:else}{capture.autoMode
									? 'Process entry'
									: 'Review entry'}
								<ArrowUpRight size={14} />{/if}</button
						>
					</div>
				</form>
			{/if}
			{#if capture.message}<p role="alert" class="capture-error">{capture.message}</p>{/if}
			{#if userId && capture.saveFailed}<div class="draft-actions">
					<ProductFeedback context="save_error" />
				</div>{/if}
			{#if capture.batchStatus}<p role="status" class="draft-actions">{capture.batchStatus}</p>{/if}
			{#if capture.inputText.trim() && !capture.autoSaving}
				<div class="draft-actions">
					<button
						type="button"
						class="text-link"
						disabled={capture.busy}
						onclick={() => (confirmingCancel = true)}
						>{capture.reflectionItems.length ? 'Cancel reflection' : 'Cancel entry'}</button
					>
				</div>
			{/if}
		{/if}
	</div>
	{#if capture.draftSaved}<p class="capture-hint" style="margin-top:7px;padding-left:3px">
			Draft kept on this device. A little space to come back to.
		</p>{/if}
</section>

<style>
	.auto-mode {
		display: flex;
		align-items: flex-start;
		gap: 0.65rem;
		padding: 0.7rem 1rem;
		border-top: 1px solid currentColor;
		border-color: color-mix(in srgb, currentColor 18%, transparent);
		cursor: pointer;
	}

	.auto-mode:has(:checked) {
		background: color-mix(in srgb, currentColor 7%, transparent);
	}

	.auto-mode input {
		width: 1rem;
		height: 1rem;
		margin-block: 0.2rem 0;
	}

	.auto-mode small {
		display: block;
	}

	.draft-actions {
		display: flex;
		gap: 0.75rem;
		padding: 0.45rem 1rem;
	}
</style>
