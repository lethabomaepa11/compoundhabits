export const feedbackReasons = {
	wrong_habit: 'Wrong habit',
	wrong_date: 'Wrong date',
	missed_item: 'Missed an item',
	setback_as_win: 'Setback counted as a win',
	other: 'Something else'
} as const;

export type ProductFeedback = {
	id: string;
	context: 'review' | 'settings' | 'save_error';
	rating: 'yes' | 'partly' | 'no' | 'report';
	reason?: keyof typeof feedbackReasons;
	note?: string;
};
