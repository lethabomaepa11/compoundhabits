import { invalidate } from '$app/navigation';
import { onMount, tick } from 'svelte';
import { toast } from 'svelte-sonner';
import type { Preview, ReflectionItem } from '#lib/types/habits.js';

type PendingItem = ReflectionItem & { requestId: string };

export function createCaptureState(props: () => { userId: string; expanded: boolean }) {
	const model = $state({
		savedMessage: '',
		savedHabit: false,
		savedSetback: false,
		savedAdvice: '',
		savedHabitId: '',
		needsReflection: false,
		outcome: 'completed' as 'completed' | 'missed',
		inputText: '',
		reflectionText: '',
		reflectionId: '',
		reflectionItems: [] as PendingItem[],
		reflectionSavedCount: 0,
		autoMode: false,
		autoSaving: false,
		reviewingItem: -1,
		replyText: '',
		replyRequestId: '',
		replyElement: undefined as HTMLTextAreaElement | undefined,
		busy: false,
		preview: null as Preview | null,
		selectedHabit: '',
		newHabitName: '',
		requestId: '',
		message: '',
		batchStatus: '',
		saveFailed: false,
		online: true,
		hydrated: false,
		draftSaved: false,
		inputElement: undefined as HTMLTextAreaElement | undefined
	});

	const target = $state({
		occurrences: 1 as number | undefined,
		frequency: 'week' as 'week' | 'month'
	});
	const needsTarget = $derived(
		model.preview?.proposal.type === 'habit' ||
			(model.preview?.proposal.type === 'activity' && model.selectedHabit === '__new__')
	);
	const userId = $derived(props().userId);

	const storageKey = $derived(`compoundhabits:draft:${userId}`);

	const labels = {
		system: 'A new system',
		habit: 'A new habit',
		activity: 'A little win',
		clarify: 'Let’s make this a little clearer'
	};

	onMount(() => {
		model.online = navigator.onLine;
		try {
			const draft = JSON.parse(localStorage.getItem(storageKey) || 'null');
			if (typeof draft?.text === 'string') {
				model.inputText = draft.text.slice(0, 2000);
				model.requestId = typeof draft.requestId === 'string' ? draft.requestId : '';
				model.replyText = typeof draft.reply === 'string' ? draft.reply.slice(0, 2000) : '';
				model.replyRequestId = typeof draft.replyRequestId === 'string' ? draft.replyRequestId : '';
				if (Array.isArray(draft.reflectionItems)) {
					model.reflectionText = model.inputText;
					model.reflectionId =
						typeof draft.reflectionId === 'string' && draft.reflectionId
							? draft.reflectionId
							: crypto.randomUUID();
					model.reflectionItems = draft.reflectionItems
						.filter(
							(item: PendingItem) =>
								item &&
								typeof item.text === 'string' &&
								typeof item.requestId === 'string' &&
								['completed', 'setback', 'habit', 'plan'].includes(item.kind)
						)
						.slice(0, 20);
					model.reflectionSavedCount = Number.isSafeInteger(draft.reflectionSavedCount)
						? draft.reflectionSavedCount
						: 0;
				}
			}
		} catch {
			/* Storage may be disabled. Capture remains available. */
		}
		model.hydrated = true;
		const update = () => {
			model.online = navigator.onLine;
		};
		window.addEventListener('online', update);
		window.addEventListener('offline', update);
		return () => {
			window.removeEventListener('online', update);
			window.removeEventListener('offline', update);
		};
	});

	function persistDraft() {
		if (!model.hydrated || !userId) return;
		try {
			if (model.inputText)
				localStorage.setItem(
					storageKey,
					JSON.stringify({
						text: model.reflectionItems.length ? model.reflectionText : model.inputText,
						requestId: model.reflectionItems.length ? '' : model.requestId,
						reply: model.reflectionItems.length ? '' : model.replyText,
						replyRequestId: model.reflectionItems.length ? '' : model.replyRequestId,
						reflectionItems: model.reflectionItems,
						reflectionId: model.reflectionId,
						reflectionSavedCount: model.reflectionSavedCount
					})
				);
			else localStorage.removeItem(storageKey);
			model.draftSaved = !!model.inputText;
		} catch {
			model.draftSaved = false;
		}
	}

	$effect(persistDraft);

	function resetPreview() {
		model.saveFailed = false;
		target.occurrences = 1;
		target.frequency = 'week';
		model.replyText = '';
		model.replyRequestId = '';
		model.preview = null;
		model.requestId = '';
		model.message = '';
	}

	function selectProposedHabit(proposal: Preview['proposal']) {
		const suggestedName = proposal.type === 'activity' ? proposal.name : null;
		model.selectedHabit = proposal.habitId || (suggestedName ? '__new__' : '');
		model.newHabitName = suggestedName ?? '';
	}

	async function editWords() {
		resetPreview();
		await tick();
		model.inputElement?.focus();
	}

	async function reply(event: Event) {
		event.preventDefault();
		if (
			model.busy ||
			!model.online ||
			!model.replyText.trim() ||
			model.preview?.proposal.type !== 'clarify'
		)
			return;
		model.busy = true;
		model.message = '';
		model.replyRequestId ||= crypto.randomUUID();
		try {
			const response = await fetch('/api/process-flow', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					text: model.replyText,
					replyTo: model.preview.entryId,
					requestId: model.replyRequestId,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
				})
			});
			const data = await response.json();
			if (!response.ok)
				throw new Error(data.message || 'Could not read your reply. Please try again.');
			model.preview = data;
			model.inputText = data.text;
			model.requestId = data.entryId;
			model.replyRequestId = '';
			model.replyText = '';
			if (data.resumed) toast.info('Reopened your latest review.');
			selectProposedHabit(data.proposal);
			model.outcome =
				model.reflectionItems[model.reviewingItem]?.kind === 'setback'
					? 'missed'
					: (data.proposal.outcome ?? 'completed');
		} catch (error) {
			model.message =
				error instanceof Error
					? error.message
					: 'Your reply is still here. Try again when connected.';
		} finally {
			model.busy = false;
		}
		await tick();
		model.replyElement?.focus();
	}

	async function submit(event?: Event) {
		event?.preventDefault();
		if (model.busy || model.inputText.trim().length < 4 || !model.online) return;
		model.busy = true;
		model.message = '';
		if (!model.autoSaving) model.batchStatus = '';
		model.savedMessage = '';
		model.requestId ||= crypto.randomUUID();
		const paragraph =
			model.reviewingItem === -1 &&
			(model.inputText.length >= 180 || model.inputText.trim().includes('\n'));
		let autoSave = false;
		let saveSingle = false;
		try {
			const response = await fetch(paragraph ? '/api/reflection-breakdown' : '/api/process-flow', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					text: model.inputText,
					requestId: model.requestId,
					timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
				})
			});
			const data = await response.json();
			if (!response.ok)
				throw new Error(data.message || 'Could not read your entry. Please try again.');
			if (paragraph) {
				model.reflectionText = model.inputText;
				model.reflectionId = model.requestId;
				model.reflectionItems = data.items.map((item: ReflectionItem) => ({
					...item,
					requestId: crypto.randomUUID()
				}));
				model.reflectionSavedCount = 0;
				persistDraft();
				autoSave = model.autoMode;
			} else {
				model.preview = data;
				selectProposedHabit(data.proposal);
				model.outcome =
					model.reflectionItems[model.reviewingItem]?.kind === 'setback'
						? 'missed'
						: (data.proposal.outcome ?? 'completed');
				saveSingle = model.reviewingItem === -1 && model.autoMode && canAutoSave(model.preview);
			}
		} catch (error) {
			model.message =
				error instanceof Error ? error.message : 'Connection lost. Your words are still here.';
		} finally {
			model.busy = false;
		}
		if (autoSave) await saveAll();
		if (saveSingle) await save();
	}

	async function save(automatic = false) {
		if (!model.preview || model.busy || !model.online) return;
		model.busy = true;
		model.saveFailed = false;
		model.message = '';
		try {
			const response = await fetch('/api/activity', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					entryId: model.preview.entryId,
					...(model.preview.proposal.type === 'activity' ? { outcome: model.outcome } : {}),
					...(needsTarget
						? { target: { ...target, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone } }
						: {}),
					...(model.selectedHabit === '__new__'
						? { newHabitName: model.newHabitName.trim() }
						: model.selectedHabit
							? { habitId: model.selectedHabit }
							: {})
				})
			});
			const data = await response.json();
			if (!response.ok)
				throw new Error(data.message || 'Could not save just yet. Please try again.');
			const kind = model.preview.proposal.type;
			model.needsReflection = data.createdItem?.data?.needs_reflection === true;
			model.savedHabitId = data.createdItem?.data?.habit_id ?? '';
			model.savedSetback = kind === 'activity' && model.outcome === 'missed';
			model.savedAdvice =
				model.savedSetback && model.preview.proposal.outcome === 'missed'
					? model.preview.proposal.message
					: '';
			model.savedHabit =
				kind === 'habit' || (kind === 'activity' && model.selectedHabit === '__new__');
			model.savedMessage = model.savedSetback
				? 'Setback saved. Your target is unchanged.'
				: kind === 'activity'
					? 'Activity saved to your journal.'
					: kind === 'habit'
						? 'Your new habit is ready.'
						: 'Your new system is ready.';
			if (model.reviewingItem >= 0) {
				model.reflectionItems = model.reflectionItems.filter(
					(_, index) => index !== model.reviewingItem
				);
				model.reviewingItem = -1;
				model.reflectionSavedCount++;
			}
			model.inputText = model.reflectionItems.length ? model.reflectionText : '';
			resetPreview();
			persistDraft();
			if (!automatic && !model.savedSetback)
				toast.success(
					kind === 'activity'
						? 'A little win, added to your story.'
						: kind === 'habit'
							? 'A new habit. A little possibility.'
							: 'A new home for your growing habits.'
				);
			try {
				if (!automatic) await invalidate('app:habits');
			} catch {
				toast.info('Your entry is saved. Refresh to see the latest progress.');
			}
			return true;
		} catch (error) {
			model.saveFailed = true;
			model.message =
				error instanceof Error
					? error.message
					: 'Connection lost. Your entry is ready when you are.';
		} finally {
			model.busy = false;
		}
	}
	async function reviewItem(index: number) {
		const item = model.reflectionItems[index];
		if (!item || item.kind === 'plan' || model.busy) return;
		resetPreview();
		model.reviewingItem = index;
		model.requestId = item.requestId;
		model.inputText = item.text;
		await submit();
	}

	async function saveAndReviewNext() {
		const index = model.reviewingItem;
		if (index < 0 || !(await save())) return;
		const next = model.reflectionItems.findIndex(
			(item, position) => position >= index && item.kind !== 'plan'
		);
		const first =
			next >= 0 ? next : model.reflectionItems.findIndex((item) => item.kind !== 'plan');
		if (first >= 0) await reviewItem(first);
	}

	function returnToReflection() {
		model.reviewingItem = -1;
		model.inputText = model.reflectionItems.length ? model.reflectionText : '';
		resetPreview();
	}

	function editReflection() {
		returnToReflection();
		if (model.reflectionSavedCount > 0)
			model.inputText = model.reflectionItems.map(({ text }) => text).join('\n');
		model.reflectionItems = [];
		model.reflectionSavedCount = 0;
		model.batchStatus = '';
	}

	function cancelDraft() {
		if (model.busy || model.autoSaving) return;
		resetPreview();
		model.inputText = '';
		model.reflectionText = '';
		model.reflectionItems = [];
		model.reflectionSavedCount = 0;
		model.reviewingItem = -1;
		model.savedMessage = '';
		model.batchStatus = '';
		persistDraft();
	}

	function skipItem() {
		if (model.busy || model.autoSaving || model.reviewingItem < 0) return;
		model.reflectionItems = model.reflectionItems.filter(
			(_, index) => index !== model.reviewingItem
		);
		returnToReflection();
		model.batchStatus = '';
		persistDraft();
	}

	function canAutoSave(preview: Preview | null, kind?: PendingItem['kind']) {
		if (!preview) return false;
		const proposal = preview.proposal;
		if (proposal.confidence < 0.9) return false;
		if (proposal.type === 'habit') return !!proposal.name && (!kind || kind === 'habit');
		if (proposal.type !== 'activity' || !proposal.occurredOn || kind === 'habit') return false;
		const outcome = proposal.outcome ?? 'completed';
		if (kind && outcome !== (kind === 'setback' ? 'missed' : 'completed')) return false;
		return (
			preview.habits.some((habit) => habit.id === proposal.habitId) ||
			(!proposal.habitId && !!proposal.name && outcome === 'completed')
		);
	}

	async function saveAll() {
		if (model.busy || model.autoSaving || !model.online) return;
		const candidates = model.reflectionItems.filter(({ kind }) => kind !== 'plan');
		if (!candidates.length) return;
		model.autoSaving = true;
		model.batchStatus = '';
		let saved = 0;
		try {
			for (const item of candidates) {
				const index = model.reflectionItems.findIndex(
					({ requestId }) => requestId === item.requestId
				);
				if (index < 0) continue;
				await reviewItem(index);
				if (canAutoSave(model.preview, item.kind) && (await save(true))) saved++;
				returnToReflection();
			}
			try {
				if (saved) await invalidate('app:habits');
			} catch {
				toast.info('Your entries are saved. Refresh to see the latest progress.');
			}
		} finally {
			model.autoSaving = false;
			model.savedMessage = '';
			model.batchStatus = saved
				? saved + (saved === 1 ? ' item saved.' : ' items saved.')
				: 'Choose Review to confirm the habit and details for each entry you want to save.';
		}
	}

	return {
		target,
		get reflectionId() {
			return model.reflectionId;
		},
		get saveFailed() {
			return model.saveFailed;
		},
		planSaved(requestId: string) {
			model.reflectionItems = model.reflectionItems.filter((item) => item.requestId !== requestId);
			model.reflectionSavedCount++;
			if (!model.reflectionItems.length) returnToReflection();
			model.batchStatus = 'Task added to your planner.';
			persistDraft();
		},
		saveAll,
		saveAndReviewNext,
		get hasNextReview() {
			return (
				model.reviewingItem >= 0 &&
				model.reflectionItems.some(
					(item, index) => index !== model.reviewingItem && item.kind !== 'plan'
				)
			);
		},
		cancelDraft,
		skipItem,
		get batchStatus() {
			return model.batchStatus;
		},
		get autoSaving() {
			return model.autoSaving;
		},
		get autoMode() {
			return model.autoMode;
		},
		set autoMode(value: boolean) {
			model.autoMode = value;
		},
		get reflectionSavedCount() {
			return model.reflectionSavedCount;
		},
		reviewItem,
		returnToReflection,
		editReflection,
		get reviewingItem() {
			return model.reviewingItem;
		},
		get reflectionItems() {
			return model.reflectionItems;
		},
		get needsTarget() {
			return needsTarget;
		},
		get validTarget() {
			return (
				!needsTarget ||
				(Number.isInteger(target.occurrences) &&
					(target.occurrences ?? 0) >= 1 &&
					(target.occurrences ?? 0) <= 2147483647)
			);
		},
		resetPreview,
		editWords,
		reply,
		submit,
		save,
		get savedMessage() {
			return model.savedMessage;
		},
		get savedSetback() {
			return model.savedSetback;
		},
		get needsReflection() {
			return model.needsReflection;
		},
		get savedHabitId() {
			return model.savedHabitId;
		},
		get savedAdvice() {
			return model.savedAdvice;
		},
		get outcome() {
			return model.outcome;
		},
		set outcome(value: 'completed' | 'missed') {
			model.outcome = value;
		},
		get savedHabit() {
			return model.savedHabit;
		},
		set savedMessage(value: typeof model.savedMessage) {
			model.savedMessage = value;
		},
		get inputText() {
			return model.inputText;
		},
		set inputText(value: typeof model.inputText) {
			model.inputText = value;
		},
		get replyText() {
			return model.replyText;
		},
		set replyText(value: typeof model.replyText) {
			model.replyText = value;
		},
		get replyRequestId() {
			return model.replyRequestId;
		},
		set replyRequestId(value: typeof model.replyRequestId) {
			model.replyRequestId = value;
		},
		get replyElement() {
			return model.replyElement;
		},
		set replyElement(value: typeof model.replyElement) {
			model.replyElement = value;
		},
		get busy() {
			return model.busy;
		},
		set busy(value: typeof model.busy) {
			model.busy = value;
		},
		get preview() {
			return model.preview;
		},
		set preview(value: typeof model.preview) {
			model.preview = value;
		},
		get selectedHabit() {
			return model.selectedHabit;
		},
		set selectedHabit(value: typeof model.selectedHabit) {
			model.selectedHabit = value;
			if (value === '__new__' && !model.newHabitName.trim()) {
				model.newHabitName = (
					model.preview?.proposal.name ||
					model.inputText
						.replace(/^On \d{4}-\d{2}-\d{2}:\s*/i, '')
						.replace(/^(?:today[, ]+)?I\s+/i, '')
						.replace(/[.!?]+$/, '')
				)
					.trim()
					.slice(0, 120);
			}
		},
		get newHabitName() {
			return model.newHabitName;
		},
		set newHabitName(value: typeof model.newHabitName) {
			model.newHabitName = value;
		},
		get message() {
			return model.message;
		},
		set message(value: typeof model.message) {
			model.message = value;
		},
		get online() {
			return model.online;
		},
		set online(value: typeof model.online) {
			model.online = value;
		},
		get draftSaved() {
			return model.draftSaved;
		},
		set draftSaved(value: typeof model.draftSaved) {
			model.draftSaved = value;
		},
		get inputElement() {
			return model.inputElement;
		},
		set inputElement(value: typeof model.inputElement) {
			model.inputElement = value;
		},
		get labels() {
			return labels;
		}
	};
}
