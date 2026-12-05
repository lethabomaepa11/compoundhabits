import type { z } from 'zod';
import type { inputSchema } from '#lib/server/intent.js';
import type { Habit, HabitSystem, Preview, Proposal } from '#lib/types/habits.js';

export type PreviewInput = z.infer<typeof inputSchema>;
type Context = { habits: Habit[]; systems: HabitSystem[] };

export interface PreviewRepository {
	find(id: string): Promise<{ text: string; proposal: Proposal; status: string } | undefined>;
	replyId(id: string): Promise<string | undefined>;
	context(text: string): Promise<Context>;
	countAttempt(): Promise<number>;
	releaseCapture(id: string): Promise<void>;
	store(
		input: PreviewInput,
		text: string,
		proposal: Proposal
	): Promise<{ kind: 'answered' | 'conflict' } | { kind: 'stored'; proposal: Proposal }>;
}

export interface PreviewDependencies {
	authorize(): Promise<void>;
	interpret(
		text: string,
		timeZone: string,
		habits: Habit[],
		systems: HabitSystem[],
		question?: string
	): Promise<Proposal>;
	reserve(requestId: string): Promise<void>;
	reportInterpretationError(cause: unknown): void;
}

export class PreviewError extends Error {
	constructor(
		readonly status: 400 | 404 | 409 | 429 | 502,
		message: string
	) {
		super(message);
	}
}

export class PreviewEntry {
	constructor(
		private readonly repository: PreviewRepository,
		private readonly dependencies: PreviewDependencies
	) {}

	private async resumeReply(parentId: string): Promise<Preview | undefined> {
		const { repository } = this;
		let id = await repository.replyId(parentId);
		if (!id) return;
		const seen = new Set([parentId]);
		while (id && !seen.has(id)) {
			seen.add(id);
			const reply = await repository.find(id);
			if (!reply) break;
			const next: string | undefined =
				reply.proposal.type === 'clarify' ? await repository.replyId(id) : undefined;
			if (!next)
				return {
					entryId: id,
					text: reply.text,
					proposal: reply.proposal,
					resumed: true,
					...(await repository.context(reply.text))
				};
			id = next;
		}
		throw new PreviewError(409, 'Could not reopen this review. Edit your words and try again.');
	}

	async execute(input: PreviewInput): Promise<Preview> {
		const { repository, dependencies } = this;
		let text = input.text;
		let question: string | undefined;
		if (input.replyTo) {
			const parent = await repository.find(input.replyTo);
			if (!parent) throw new PreviewError(404, 'That conversation could not be found.');
			if (parent.status !== 'pending' || parent.proposal.type !== 'clarify')
				throw new PreviewError(409, 'This entry is already ready for review.');
			text = parent.text + '\n\nClarification: ' + input.text;
			question = parent.proposal.message;
			const existing = await repository.find(input.requestId);
			if (existing && existing.text !== text)
				throw new PreviewError(409, 'This request ID was already used for different text.');
			const resumed = await this.resumeReply(input.replyTo);
			if (resumed) return resumed;
			if (text.length > 2000)
				throw new PreviewError(
					400,
					'This conversation is getting long. Edit your words into one entry to continue.'
				);
		}

		const existing = await repository.find(input.requestId);
		const context = await repository.context(text);
		if (existing) {
			if (existing.text !== text)
				throw new PreviewError(409, 'This request ID was already used for different text.');
			return { entryId: input.requestId, text, proposal: existing.proposal, ...context };
		}

		await dependencies.authorize();

		if ((await repository.countAttempt()) > 10)
			throw new PreviewError(429, 'Please wait a minute before interpreting more entries.');
		if (!input.replyTo) await dependencies.reserve(input.requestId);
		let proposal: Proposal;
		try {
			proposal = await dependencies.interpret(
				text,
				input.timeZone,
				context.habits,
				context.systems,
				question
			);
		} catch (cause) {
			if (!input.replyTo) await repository.releaseCapture(input.requestId);
			dependencies.reportInterpretationError(cause);
			throw new PreviewError(
				502,
				'We could not interpret that entry right now. Your text is still here; please try again.'
			);
		}
		const stored = await repository.store(input, text, proposal);
		if (stored.kind === 'answered' && input.replyTo) {
			const resumed = await this.resumeReply(input.replyTo);
			if (resumed) return resumed;
		}
		if (stored.kind !== 'stored')
			throw new PreviewError(409, 'Please retry with a new request ID.');
		return { entryId: input.requestId, text, proposal: stored.proposal, ...context };
	}
}
