import { expect, it, vi } from 'vitest';
import { ConfirmEntry, type ReviewedEntryRepository } from './confirm-entry.js';

const habitId = 'dd172984-6089-4da5-9d12-e19c3e2de07c';
const proposal = {
	type: 'activity',
	name: null,
	description: null,
	category: null,
	systemId: null,
	habitId,
	confidence: 1,
	message: 'Save your walk.',
	occurredOn: '2026-12-03',
	quantity: 20,
	unit: 'minutes'
};

function setup(entry: Awaited<ReturnType<ReviewedEntryRepository['lock']>>) {
	const repository = {
		lock: vi.fn().mockResolvedValue(entry),
		ownsHabit: vi.fn().mockResolvedValue(true),
		ownsSystem: vi.fn(),
		saveSystem: vi.fn(),
		saveHabit: vi.fn(),
		saveActivity: vi.fn().mockResolvedValue({ id: 'activity' }),
		complete: vi.fn()
	} satisfies ReviewedEntryRepository;
	return {
		repository,
		service: new ConfirmEntry({
			transaction: async (ownerId, work) => {
				expect(ownerId).toBe('owner');
				return work(repository);
			}
		})
	};
}

const receipt = { type: 'activity', data: { id: 'activity' } } as const;

it('replays an existing confirmation without parsing or writing it again', async () => {
	const { service, repository } = setup({
		id: 'entry',
		text: '',
		status: 'committed',
		result: receipt,
		proposal: null
	});
	expect(await service.execute('owner', { entryId: 'entry' })).toEqual(receipt);
	expect(repository.saveActivity).not.toHaveBeenCalled();
	expect(repository.complete).not.toHaveBeenCalled();
});

it('saves the reviewed activity and persists the same receipt', async () => {
	const { service, repository } = setup({
		id: 'entry',
		text: 'Walked today',
		status: 'pending',
		result: receipt,
		proposal
	});
	expect(await service.execute('owner', { entryId: 'entry' })).toEqual(receipt);
	expect(repository.saveActivity).toHaveBeenCalledWith(
		'entry',
		'Walked today',
		habitId,
		'2026-12-03',
		20,
		'minutes',
		undefined
	);
	expect(repository.complete).toHaveBeenCalledWith('entry', receipt);
});
