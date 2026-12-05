export type HabitSystem = { id: string; name: string; description: string; category: string };
export type Habit = {
	id: string;
	name: string;
	description: string;
	system_id: string | null;
	activity_count?: number;
	last_activity?: string | null;
	aliases?: string[];
};
export type Activity = {
	outcome?: 'completed' | 'missed';
	id: string;
	text: string;
	habit_id: string;
	habit_name: string;
	occurred_on: string;
	quantity: string | null;
	unit: string | null;
};
export type Proposal = {
	outcome?: 'completed' | 'missed';
	type: 'system' | 'habit' | 'activity' | 'clarify';
	name: string | null;
	description: string | null;
	category: string | null;
	systemId: string | null;
	habitId: string | null;
	confidence: number;
	message: string;
	occurredOn: string | null;
	quantity: number | null;
	unit: string | null;
};
export type Preview = {
	resumed?: boolean;
	text: string;
	entryId: string;
	proposal: Proposal;
	habits: Habit[];
	systems: HabitSystem[];
};

export type ReflectionItem = { kind: 'completed' | 'setback' | 'habit' | 'plan'; text: string };
