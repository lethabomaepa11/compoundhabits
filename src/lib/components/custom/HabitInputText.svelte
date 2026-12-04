<script lang="ts">
	import {
		ArrowUpRight,
		Sparkles,
		Check,
		LoaderCircle,
		Pencil,
		WifiOff,
		ShieldCheck
	} from '@lucide/svelte';
	import { createCaptureState } from '#lib/states/capture.state.svelte.js';
	let { userId = '', expanded = false }: { userId?: string; expanded?: boolean } = $props();
	const state = createCaptureState(() => ({ userId, expanded }));
</script>

<section id="capture" aria-label="Add an entry" aria-busy={state.busy} class:expanded>
	{#if state.savedMessage}<p class="capture-success" role="status">
			<Check size={16} />{state.savedMessage} You can add another entry below.
		</p>{/if}
	<div class="capture-card">
		<div class="capture-top">
			<Sparkles size={15} class="capture-spark" /><span class="capture-label">A moment for you</span
			><span class="eyebrow">Little actions. Lasting change.</span>
		</div>
		{#if state.preview}
			<div class="capture-preview" aria-live="polite">
				<p class="eyebrow">{state.labels[state.preview.proposal.type]}</p>
				<h2 class="preview-title">
					{state.preview.proposal.name ||
						(state.preview.proposal.type === 'activity'
							? 'That counts. Let’s keep it.'
							: 'One small thing at a time.')}
				</h2>
				<blockquote class="preview-original">{state.inputText}</blockquote>
				<p class="preview-message">{state.preview.proposal.message}</p>
				{#if state.preview.proposal.type === 'clarify'}
					<form class="capture-conversation" onsubmit={state.reply}>
						<label for="capture-reply">Your reply</label>
						<textarea
							id="capture-reply"
							bind:this={state.replyElement}
							bind:value={state.replyText}
							oninput={() => (state.replyRequestId = '')}
							disabled={state.busy}
							maxlength={2000}
							rows={3}
							placeholder="Tell me a little more..."
							onkeydown={(event) => {
								if ((event.metaKey || event.ctrlKey) && event.key === 'Enter')
									void state.reply(event);
							}}></textarea>
						<div class="conversation-actions">
							<span class="muted">Nothing is logged until you review and save.</span><button
								class="btn small"
								type="submit"
								disabled={state.busy || !state.online || !state.replyText.trim()}
								>{#if state.busy}<LoaderCircle size={14} class="spinner" />Reading your reply{:else}Continue
									<ArrowUpRight size={14} />{/if}</button
							>
						</div>
					</form>
				{/if}
				{#if state.preview.proposal.description}<p class="preview-message muted">
						{state.preview.proposal.description}
					</p>{/if}
				{#if state.preview.proposal.type === 'activity'}
					<div class="form-field">
						<label for="entry-habit">Where does this little win belong?</label><select
							id="entry-habit"
							bind:value={state.selectedHabit}
							disabled={state.busy}
							><option value="">Choose a habit</option
							>{#each state.preview.habits as habit (habit.id)}<option value={habit.id}
									>{habit.name}</option
								>{/each}<option value="__new__">+ Give it a new habit</option></select
						>
					</div>
					{#if state.selectedHabit === '__new__'}<div class="form-field">
							<label for="new-habit-name">What would you like to call it?</label><input
								id="new-habit-name"
								bind:value={state.newHabitName}
								disabled={state.busy}
								maxlength={120}
								placeholder="Reading, morning walks, a little movement…"
							/>
						</div>{/if}
					<div class="preview-details">
						<span>{state.preview.proposal.occurredOn}</span
						>{#if state.preview.proposal.quantity !== null}<span
								>{state.preview.proposal.quantity} {state.preview.proposal.unit || ''}</span
							>{/if}
					</div>
				{:else if state.preview.proposal.type === 'habit'}<div class="preview-details">
						<span
							>{state.preview.systems.find(
								(system) => system.id === state.preview?.proposal.systemId
							)?.name || 'Your personal habits'}</span
						>
					</div>{/if}
			</div>
			<div class="capture-bottom">
				<button
					class="text-link"
					style="border:0;background:none"
					onclick={state.editWords}
					disabled={state.busy}><Pencil size={12} />Edit your words</button
				>{#if state.preview.proposal.type !== 'clarify'}<button
						class="btn small"
						onclick={state.save}
						disabled={state.busy ||
							!state.online ||
							(state.preview.proposal.type === 'activity' &&
								(!state.selectedHabit ||
									(state.selectedHabit === '__new__' && !state.newHabitName.trim())))}
						>{#if state.busy}<LoaderCircle size={13} class="spinner" />Saving your moment…{:else}Looks
							right. Save it <Check size={14} />{/if}</button
					>{/if}
			</div>
		{:else}
			<form onsubmit={state.submit}>
				<textarea
					bind:this={state.inputElement}
					bind:value={state.inputText}
					oninput={state.resetPreview}
					onkeydown={(event) => {
						if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') void state.submit(event);
					}}
					disabled={state.busy}
					maxlength={2000}
					class="capture-input"
					aria-label="Your intention or activity"
					placeholder="What’s one small thing you did, or want to do?"
					rows={expanded ? 5 : 2}></textarea>
				{#if !state.inputText}<div class="capture-suggestions">
						<button
							type="button"
							class="suggestion"
							onclick={() => state.suggest('I want to read for 20 minutes each evening.')}
							><span aria-hidden="true">↗</span> Build a reading habit</button
						><button
							type="button"
							class="suggestion"
							onclick={() => state.suggest('I walked for 20 minutes today.')}
							>Log a little movement</button
						><button
							type="button"
							class="suggestion"
							onclick={() => state.suggest('Create a wellbeing system for my health habits.')}
							>Start a wellbeing system</button
						>
					</div>{/if}
				<div class="capture-bottom">
					<span class="capture-hint" aria-live="polite"
						>{#if state.busy}Finding a place for your words…{:else if !state.online}<WifiOff
								size={12}
								style="display:inline;margin-right:4px"
							/>Offline. Keep writing; review when you reconnect.{:else}<ShieldCheck
								size={11}
								style="display:inline;margin-right:4px"
							/>Your words. You review before saving. <kbd>⌘ / Ctrl ↵</kbd>{/if}</span
					><button
						type="submit"
						class="btn small"
						disabled={state.busy || !state.online || state.inputText.trim().length < 4}
						>{#if state.busy}<LoaderCircle size={14} class="spinner" />One moment{:else}Review entry <ArrowUpRight
								size={14}
							/>{/if}</button
					>
				</div>
			</form>
		{/if}
		{#if state.message}<p role="alert" class="capture-error">{state.message}</p>{/if}
	</div>
	{#if state.draftSaved}<p class="capture-hint" style="margin-top:7px;padding-left:3px">
			Draft kept on this device. A little space to come back to.
		</p>{/if}
</section>
