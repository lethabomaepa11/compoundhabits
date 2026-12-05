import { page } from 'vitest/browser';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Capture from './HabitInputText.svelte';

vi.mock('$app/navigation', () => ({ invalidate: async () => {} }));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), info: vi.fn() } }));

it('reviews a capture and waits for confirmation before saving it', async () => {
	const preview = {
		entryId: 'example',
		proposal: {
			type: 'habit',
			name: 'Read after lunch',
			description: 'Read two pages',
			systemId: null
		},
		habits: [],
		systems: []
	};
	const fetch = vi
		.fn<(url: string, options: RequestInit) => Promise<Response>>()
		.mockImplementationOnce(async () => Response.json(preview))
		.mockImplementationOnce(async () => Response.json({ success: true }));
	vi.stubGlobal('fetch', fetch);
	try {
		render(Capture);
		await page
			.getByRole('textbox', { name: 'Your intention or activity' })
			.fill('I want to read after lunch');
		await page.getByRole('button', { name: 'Review entry' }).click();
		await expect.element(page.getByRole('heading', { name: 'Read after lunch' })).toBeVisible();
		expect(fetch).toHaveBeenCalledTimes(1);
		await page.getByRole('button', { name: 'Looks right. Save it' }).click();
		await expect
			.element(page.getByRole('status'))
			.toHaveTextContent('Your new habit is ready. You can add another entry below.');
		expect(JSON.parse(String(fetch.mock.calls[1][1].body)).target).toMatchObject({
			occurrences: 1,
			frequency: 'week'
		});
		expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/process-flow', '/api/activity']);
	} finally {
		vi.unstubAllGlobals();
	}
});

it.each([false, true])(
	'keeps unsaved reflection items visible (auto mode: %s)',
	async (autoMode) => {
		const userId = 'reflection-test-' + autoMode;
		const text =
			'Today I walked for ten minutes.\nI also read five pages.\nTomorrow I will review my budget.';
		const items = [
			{ kind: 'completed', text: 'I walked for ten minutes today.' },
			{ kind: 'completed', text: 'I read five pages today.' },
			{ kind: 'plan', text: 'Tomorrow I will review my budget.' }
		];
		const habit = { id: 'habit', name: 'Daily practice' };
		const fetch = vi.fn(async (url: string, options: RequestInit) => {
			if (url === '/api/reflection-breakdown') return Response.json({ items });
			if (url === '/api/process-flow') {
				const isReading = JSON.parse(String(options.body)).text === items[1].text;
				return Response.json({
					entryId: 'entry',
					proposal: {
						type: 'activity',
						habitId: isReading ? null : habit.id,
						name: isReading ? 'Read a book' : 'Take a short walk',
						outcome: 'completed',
						occurredOn: '2026-12-05',
						confidence: 1
					},
					habits: [habit],
					systems: []
				});
			}
			return Response.json({ success: true });
		});
		vi.stubGlobal('fetch', fetch);
		try {
			const view = await render(Capture, { userId });
			await page.getByRole('textbox', { name: 'Your intention or activity' }).fill(text);
			if (autoMode) await page.getByRole('checkbox', { name: /auto-save/i }).click();
			await page.getByRole('button', { name: autoMode ? 'Process entry' : 'Review entry' }).click();
			if (!autoMode) {
				await page.getByRole('button', { name: 'Review', exact: true }).first().click();
				const habitPicker = page.getByRole('combobox', { name: 'Where does this little win belong?' });
				await habitPicker.selectOptions('__new__');
				await expect
					.element(page.getByRole('textbox', { name: 'What would you like to call it?' }))
					.toHaveValue('Take a short walk');
				await habitPicker.selectOptions(habit.id);
				await page.getByRole('button', { name: 'Save and review next item' }).click();
				await expect
					.element(page.getByRole('textbox', { name: 'What would you like to call it?' }))
					.toHaveValue('Read a book');
				await page.getByRole('button', { name: 'Back to reflection' }).click();
				await expect.element(page.getByText('1 saved · 2 remaining')).toBeVisible();
				await view.unmount();
				await render(Capture, { userId });
				await expect.element(page.getByText('1 saved · 2 remaining')).toBeVisible();
				await page.getByRole('button', { name: 'Save all', exact: true }).click();
			}
			await expect.element(page.getByText('2 saved · 1 remaining')).toBeVisible();
			await expect.element(page.getByText(items[2].text, { exact: true })).toBeVisible();
			const saves = fetch.mock.calls.filter(([url]) => url === '/api/activity');
			expect(saves).toHaveLength(2);
			expect(JSON.parse(String(saves[1][1].body))).toMatchObject({
				newHabitName: 'Read a book',
				target: { occurrences: 1, frequency: 'week' }
			});
			await page.getByRole('button', { name: 'Cancel reflection' }).click();
			await page.getByRole('button', { name: 'Keep editing' }).click();
			await expect.element(page.getByText(items[2].text, { exact: true })).toBeVisible();
			await page.getByRole('button', { name: 'Cancel reflection' }).click();
			await page.getByRole('button', { name: 'Discard draft' }).click();
			await expect
				.element(page.getByRole('textbox', { name: 'Your intention or activity' }))
				.toHaveValue('');
			expect(localStorage.getItem('compoundhabits:draft:' + userId)).toBeNull();
		} finally {
			localStorage.removeItem('compoundhabits:draft:' + userId);
			vi.unstubAllGlobals();
		}
	}
);
