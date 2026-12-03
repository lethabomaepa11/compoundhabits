import { HabitTarget } from '../domain/habit-target.js';

export type HabitChoice = { id: string } | { name: string; target: HabitTarget };
export type ManualCompletion = {
	requestId: string;
	date: string;
	habit: HabitChoice;
	note: string;
	reminder?: boolean;
};
export class TrackingError extends Error {
	constructor(
		readonly status: 404 | 409,
		message: string
	) {
		super(message);
	}
}

export interface TrackingRepository {
	create(name: string, target: HabitTarget, date: string): Promise<string>;
	record(command: ManualCompletion): Promise<string>;
	undo(id: string): Promise<void>;
}

export class TrackHabit {
	constructor(private readonly repository: TrackingRepository) {}
	create(name: string, target: HabitTarget, date: string) {
		return this.repository.create(name, target, date);
	}
	record(command: ManualCompletion) {
		return this.repository.record(command);
	}
	undo(id: string) {
		return this.repository.undo(id);
	}
}
