import { proposalSchema } from '#lib/server/intent.js';
import type { Proposal } from '#lib/types/habits.js';

export type InitialTarget = {
	occurrences: number;
	frequency: 'week' | 'month';
	effectiveOn: string;
};
export type Confirmation = {
	entryId: string;
	habitId?: string;
	newHabitName?: string;
	target?: InitialTarget;
	outcome?: 'completed' | 'missed';
};
export type ConfirmationResult = {
	type: Exclude<Proposal['type'], 'clarify'>;
	data: unknown;
};

export interface ReviewedEntryRepository {
	lock(entryId: string): Promise<{
		id: string;
		text: string;
		proposal: unknown;
		status: 'pending' | 'committed';
		result: ConfirmationResult;
	} | null>;
	ownsSystem(id: string): Promise<boolean>;
	ownsHabit(id: string): Promise<boolean>;
	saveSystem(name: string, description: string, category: string): Promise<unknown>;
	saveHabit(
		name: string,
		description: string,
		systemId: string | null,
		target?: InitialTarget
	): Promise<{ id: string }>;
	saveActivity(
		entryId: string,
		text: string,
		habitId: string,
		date: string,
		quantity: number | null,
		unit: string | null,
		outcome?: 'completed' | 'missed'
	): Promise<unknown>;
	complete(entryId: string, result: ConfirmationResult): Promise<void>;
}

export interface ConfirmationStore {
	transaction<T>(
		ownerId: string,
		work: (repository: ReviewedEntryRepository) => Promise<T>
	): Promise<T>;
}

export class ConfirmationError extends Error {
	constructor(
		readonly status: 404 | 422,
		message: string
	) {
		super(message);
	}
}

export class ConfirmEntry {
	constructor(private readonly store: ConfirmationStore) {}

	execute(ownerId: string, input: Confirmation): Promise<ConfirmationResult> {
		return this.store.transaction(ownerId, async (repository) => {
			const entry = await repository.lock(input.entryId);
			if (!entry) throw new ConfirmationError(404, 'Entry not found.');
			if (entry.status === 'committed') return entry.result;

			const proposal = proposalSchema.parse(entry.proposal);
			let result: ConfirmationResult;
			switch (proposal.type) {
				case 'clarify':
					throw new ConfirmationError(422, 'Please clarify your entry before saving.');
				case 'system':
					if (!proposal.name) throw new ConfirmationError(422, 'A system name is required.');
					result = {
						type: 'system',
						data: await repository.saveSystem(
							proposal.name,
							proposal.description || '',
							proposal.category || 'Personal'
						)
					};
					break;
				case 'habit':
					if (!proposal.name) throw new ConfirmationError(422, 'A habit name is required.');
					if (proposal.systemId && !(await repository.ownsSystem(proposal.systemId)))
						throw new ConfirmationError(422, 'That system is no longer available.');
					result = {
						type: 'habit',
						data: await repository.saveHabit(
							proposal.name,
							proposal.description || '',
							proposal.systemId,
							input.target
						)
					};
					break;
				case 'activity': {
					const habitId = input.newHabitName
						? (
								await repository.saveHabit(
									input.newHabitName,
									'',
									null,
									input.target && {
										...input.target,
										effectiveOn: proposal.occurredOn ?? input.target.effectiveOn
									}
								)
							).id
						: input.habitId || proposal.habitId;
					if (!habitId || !proposal.occurredOn)
						throw new ConfirmationError(422, 'Choose a habit for this activity.');
					if (!(await repository.ownsHabit(habitId)))
						throw new ConfirmationError(422, 'Choose one of your own habits.');
					result = {
						type: 'activity',
						data: await repository.saveActivity(
							entry.id,
							entry.text,
							habitId,
							proposal.occurredOn,
							proposal.quantity,
							proposal.unit,
							input.outcome ?? proposal.outcome
						)
					};
					break;
				}
			}
			await repository.complete(entry.id, result);
			return result;
		});
	}
}
