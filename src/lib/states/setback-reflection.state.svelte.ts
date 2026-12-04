export function createSetbackReflection(habitName: () => string) {
	const state = $state({
		reply: '',
		previousReply: '',
		busy: false,
		error: '',
		action: '',
		smallerAction: ''
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const reply = state.reply.trim();
		if (!reply || state.busy) return;
		state.busy = true;
		state.error = '';
		try {
			const response = await fetch('/api/habit-coaching', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					goal: JSON.stringify({
						habit: habitName(),
						priorBarrier: state.previousReply,
						priorSuggestion: state.action,
						latestBarrier: reply
					})
				})
			});
			const result = await response.json();
			if (!response.ok) throw new Error(result.message || 'Could not suggest a next step.');
			state.previousReply = reply;
			state.reply = '';
			state.action = result.action;
			state.smallerAction = result.smallerAction;
		} catch (cause) {
			state.error = cause instanceof Error ? cause.message : 'Could not suggest a next step.';
		} finally {
			state.busy = false;
		}
	}

	return { state, submit };
}
