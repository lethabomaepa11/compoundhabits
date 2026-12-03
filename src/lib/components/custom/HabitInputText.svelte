<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { onMount, tick } from 'svelte';
	import {
		ArrowUpRight,
		Sparkles,
		Check,
		LoaderCircle,
		Pencil,
		WifiOff,
		ShieldCheck
	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { Preview } from '#lib/types/habits.js';
	let { userId = '', expanded = false }: { userId?: string; expanded?: boolean } = $props();
	let savedMessage = $state('');
	let inputText = $state('');
	let replyText = $state('');
	let replyRequestId = $state('');
	let replyElement = $state<HTMLTextAreaElement>();
	let busy = $state(false);
	let preview = $state<Preview | null>(null);
	let selectedHabit = $state('');
	let newHabitName = $state('');
	let requestId = $state('');
	let message = $state('');
	let online = $state(true);
	let hydrated = $state(false);
	let draftSaved = $state(false);
	let inputElement = $state<HTMLTextAreaElement>();
	const storageKey = $derived(`compoundhabits:draft:${userId}`);
	const labels = {
		system: 'A new system',
		habit: 'A new habit',
		activity: 'A little win',
		clarify: 'Let’s make this a little clearer'
	};
	onMount(() => {
		online = navigator.onLine;
		try {
			const draft = JSON.parse(localStorage.getItem(storageKey) || 'null');
			if (typeof draft?.text === 'string') {
				inputText = draft.text.slice(0, 2000);
				requestId = typeof draft.requestId === 'string' ? draft.requestId : '';
				replyText = typeof draft.reply === 'string' ? draft.reply.slice(0, 2000) : '';
				replyRequestId = typeof draft.replyRequestId === 'string' ? draft.replyRequestId : '';
			}
		} catch {
			/* Storage may be disabled. Capture remains available. */
		}
		hydrated = true;
		const update = () => {
			online = navigator.onLine;
		};
		window.addEventListener('online', update);
		window.addEventListener('offline', update);
		return () => {
			window.removeEventListener('online', update);
			window.removeEventListener('offline', update);
		};
	});
	$effect(() => {
		if (!hydrated || !userId) return;
		try {
			if (inputText)
				localStorage.setItem(
					storageKey,
					JSON.stringify({ text: inputText, requestId, reply: replyText, replyRequestId })
				);
			else localStorage.removeItem(storageKey);
			draftSaved = !!inputText;
		} catch {
			draftSaved = false;
		}
	});
	function resetPreview() {
		replyText = '';
		replyRequestId = '';
		preview = null;
		requestId = '';
		message = '';
	}
	async function editWords() {
		resetPreview();
		await tick();
		inputElement?.focus();
	}
	function suggest(text: string) {
		inputText = text;
		resetPreview();
		inputElement?.focus();
	}
	async function reply(event: Event) {
		event.preventDefault();
		if (busy || !online || !replyText.trim() || preview?.proposal.type !== 'clarify') return;
		busy = true;
		message = '';
		replyRequestId ||= crypto.randomUUID();
		try {
			const response = await fetch('/api/process-flow', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					text: replyText,
					replyTo: preview.entryId,
					requestId: replyRequestId,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
				})
			});
			const data = await response.json();
			if (!response.ok)
				throw new Error(data.message || 'Could not read your reply. Please try again.');
			preview = data;
			inputText = data.text;
			requestId = replyRequestId;
			replyRequestId = '';
			replyText = '';
			selectedHabit = data.proposal.habitId || '';
			newHabitName = '';
		} catch (error) {
			message =
				error instanceof Error
					? error.message
					: 'Your reply is still here. Try again when connected.';
		} finally {
			busy = false;
		}
		await tick();
		replyElement?.focus();
	}
	async function submit(event: Event) {
		event.preventDefault();
		if (busy || inputText.trim().length < 4 || !online) return;
		busy = true;
		message = '';
		savedMessage = '';
		requestId ||= crypto.randomUUID();
		try {
			const response = await fetch('/api/process-flow', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					text: inputText,
					requestId,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
				})
			});
			const data = await response.json();
			if (!response.ok)
				throw new Error(data.message || 'Could not read your entry. Please try again.');
			preview = data;
			selectedHabit = data.proposal.habitId || '';
			newHabitName = '';
		} catch (error) {
			message =
				error instanceof Error ? error.message : 'Connection lost. Your words are still here.';
		} finally {
			busy = false;
		}
	}
	async function save() {
		if (!preview || busy || !online) return;
		busy = true;
		message = '';
		try {
			const response = await fetch('/api/activity', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					entryId: preview.entryId,
					...(selectedHabit === '__new__'
						? { newHabitName: newHabitName.trim() }
						: selectedHabit
							? { habitId: selectedHabit }
							: {})
				})
			});
			const data = await response.json();
			if (!response.ok)
				throw new Error(data.message || 'Could not save just yet. Please try again.');
			const kind = preview.proposal.type;
			savedMessage =
				kind === 'activity'
					? 'Activity saved to your journal.'
					: kind === 'habit'
						? 'Your new habit is ready.'
						: 'Your new system is ready.';
			inputText = '';
			resetPreview();
			toast.success(
				kind === 'activity'
					? 'A little win, added to your story.'
					: kind === 'habit'
						? 'A new habit. A little possibility.'
						: 'A new home for your growing habits.'
			);
			try {
				await invalidate('app:habits');
			} catch {
				toast.info('Your entry is saved. Refresh to see the latest progress.');
			}
		} catch (error) {
			message =
				error instanceof Error
					? error.message
					: 'Connection lost. Your entry is ready when you are.';
		} finally {
			busy = false;
		}
	}
</script>

<section id="capture" aria-label="Add an entry" aria-busy={busy} class:expanded>
	{#if savedMessage}<p class="capture-success" role="status">
			<Check size={16} />{savedMessage} You can add another entry below.
		</p>{/if}
	<div class="capture-card">
		<div class="capture-top">
			<Sparkles size={15} class="capture-spark" /><span class="capture-label">A moment for you</span
			><span class="eyebrow">Little actions. Lasting change.</span>
		</div>
		{#if preview}
			<div class="capture-preview" aria-live="polite">
				<p class="eyebrow">{labels[preview.proposal.type]}</p>
				<h2 class="preview-title">
					{preview.proposal.name ||
						(preview.proposal.type === 'activity'
							? 'That counts. Let’s keep it.'
							: 'One small thing at a time.')}
				</h2>
				<blockquote class="preview-original">{inputText}</blockquote>
				<p class="preview-message">{preview.proposal.message}</p>
				{#if preview.proposal.type === 'clarify'}
					<form class="capture-conversation" onsubmit={reply}>
						<label for="capture-reply">Your reply</label>
						<textarea
							id="capture-reply"
							bind:this={replyElement}
							bind:value={replyText}
							oninput={() => (replyRequestId = '')}
							disabled={busy}
							maxlength={2000}
							rows={3}
							placeholder="Tell me a little more..."
							onkeydown={(event) => {
								if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') void reply(event);
							}}></textarea>
						<div class="conversation-actions">
							<span class="muted">Nothing is logged until you review and save.</span><button
								class="btn small"
								type="submit"
								disabled={busy || !online || !replyText.trim()}
								>{#if busy}<LoaderCircle size={14} class="spinner" />Reading your reply{:else}Continue
									<ArrowUpRight size={14} />{/if}</button
							>
						</div>
					</form>
				{/if}
				{#if preview.proposal.description}<p class="preview-message muted">
						{preview.proposal.description}
					</p>{/if}
				{#if preview.proposal.type === 'activity'}
					<div class="form-field">
						<label for="entry-habit">Where does this little win belong?</label><select
							id="entry-habit"
							bind:value={selectedHabit}
							disabled={busy}
							><option value="">Choose a habit</option
							>{#each preview.habits as habit (habit.id)}<option value={habit.id}
									>{habit.name}</option
								>{/each}<option value="__new__">+ Give it a new habit</option></select
						>
					</div>
					{#if selectedHabit === '__new__'}<div class="form-field">
							<label for="new-habit-name">What would you like to call it?</label><input
								id="new-habit-name"
								bind:value={newHabitName}
								disabled={busy}
								maxlength={120}
								placeholder="Reading, morning walks, a little movement…"
							/>
						</div>{/if}
					<div class="preview-details">
						<span>{preview.proposal.occurredOn}</span>{#if preview.proposal.quantity !== null}<span
								>{preview.proposal.quantity} {preview.proposal.unit || ''}</span
							>{/if}
					</div>
				{:else if preview.proposal.type === 'habit'}<div class="preview-details">
						<span
							>{preview.systems.find((system) => system.id === preview?.proposal.systemId)?.name ||
								'Your personal habits'}</span
						>
					</div>{/if}
			</div>
			<div class="capture-bottom">
				<button
					class="text-link"
					style="border:0;background:none"
					onclick={editWords}
					disabled={busy}><Pencil size={12} />Edit your words</button
				>{#if preview.proposal.type !== 'clarify'}<button
						class="btn small"
						onclick={save}
						disabled={busy ||
							!online ||
							(preview.proposal.type === 'activity' &&
								(!selectedHabit || (selectedHabit === '__new__' && !newHabitName.trim())))}
						>{#if busy}<LoaderCircle size={13} class="spinner" />Saving your moment…{:else}Looks
							right. Save it <Check size={14} />{/if}</button
					>{/if}
			</div>
		{:else}
			<form onsubmit={submit}>
				<textarea
					bind:this={inputElement}
					bind:value={inputText}
					oninput={resetPreview}
					onkeydown={(event) => {
						if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') void submit(event);
					}}
					disabled={busy}
					maxlength={2000}
					class="capture-input"
					aria-label="Your intention or activity"
					placeholder="What’s one small thing you did, or want to do?"
					rows={expanded ? 5 : 2}></textarea>
				{#if !inputText}<div class="capture-suggestions">
						<button
							type="button"
							class="suggestion"
							onclick={() => suggest('I want to read for 20 minutes each evening.')}
							><span aria-hidden="true">↗</span> Build a reading habit</button
						><button
							type="button"
							class="suggestion"
							onclick={() => suggest('I walked for 20 minutes today.')}
							>Log a little movement</button
						><button
							type="button"
							class="suggestion"
							onclick={() => suggest('Create a wellbeing system for my health habits.')}
							>Start a wellbeing system</button
						>
					</div>{/if}
				<div class="capture-bottom">
					<span class="capture-hint" aria-live="polite"
						>{#if busy}Finding a place for your words…{:else if !online}<WifiOff
								size={12}
								style="display:inline;margin-right:4px"
							/>Offline. Keep writing; review when you reconnect.{:else}<ShieldCheck
								size={11}
								style="display:inline;margin-right:4px"
							/>Your words. You review before saving. <kbd>⌘ / Ctrl ↵</kbd>{/if}</span
					><button
						type="submit"
						class="btn small"
						disabled={busy || !online || inputText.trim().length < 4}
						>{#if busy}<LoaderCircle size={14} class="spinner" />One moment{:else}Review entry <ArrowUpRight
								size={14}
							/>{/if}</button
					>
				</div>
			</form>
		{/if}
		{#if message}<p role="alert" class="capture-error">{message}</p>{/if}
	</div>
	{#if draftSaved}<p class="capture-hint" style="margin-top:7px;padding-left:3px">
			Draft kept on this device. A little space to come back to.
		</p>{/if}
</section>
