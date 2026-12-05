import { z } from 'zod';

export const plannedTaskInput = z.strictObject({
	id: z.uuid(),
	title: z.string().trim().min(1).max(500),
	dueOn: z.iso.date(),
	dueTime: z.union([z.iso.time({ precision: -1 }), z.literal('')])
});

export type PlannedTaskInput = z.infer<typeof plannedTaskInput>;
export type PlannedTask = PlannedTaskInput & { completed: boolean };

export interface PlannerRepository {
	list(): Promise<PlannedTask[]>;
	create(task: PlannedTaskInput): Promise<boolean>;
	setCompleted(id: string, completed: boolean): Promise<boolean>;
}
