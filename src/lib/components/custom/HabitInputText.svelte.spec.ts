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
