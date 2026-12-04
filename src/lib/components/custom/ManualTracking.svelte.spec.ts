import { page } from 'vitest/browser';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ManualTracking from './ManualTracking.svelte';

vi.mock('$app/navigation', () => ({ invalidate: async () => {} }));

it('records one completion without text and can undo it', async () => {
	const send = vi.fn((_url: string, _options: RequestInit) =>
		Promise.resolve(Response.json({ id: 'completion' }))
	);
	vi.stubGlobal('fetch', send);
	try {
		render(ManualTracking, { habits: [{ id: 'reading', name: 'Reading' }] });
		await page.getByRole('combobox', { name: 'Habit', exact: true }).selectOptions('reading');
		await page.getByRole('button', { name: 'Save completion' }).click();
		await expect.element(page.getByText(/^Completion saved\./)).toBeVisible();
		expect(send).toHaveBeenCalledTimes(1);
		expect(JSON.parse(String(send.mock.calls[0][1].body))).toMatchObject({
			action: 'record',
			habit: { id: 'reading' },
			note: ''
		});
		await page.getByRole('button', { name: 'Undo' }).click();
		await expect.element(page.getByText(/^Completion saved\./)).not.toBeInTheDocument();
		expect(JSON.parse(String(send.mock.calls[1][1].body))).toEqual({
			action: 'undo',
			id: 'completion'
		});
	} finally {
		vi.unstubAllGlobals();
	}
});

it('shows a unique exact match even when twenty partial matches precede it', async () => {
	const habits = Array.from({ length: 20 }, (_, index) => ({
		id: String(index),
		name: 'Read chapter ' + (index + 1)
	}));
	habits.push({ id: 'reading', name: 'Read' });
	render(ManualTracking, { habits });
	await page.getByRole('textbox', { name: 'Find a habit' }).fill('Read');
	await expect
		.element(page.getByRole('combobox', { name: 'Habit', exact: true }))
		.toHaveValue('reading');
	await expect.element(page.getByText('Page 2 of 2')).toBeVisible();
});
