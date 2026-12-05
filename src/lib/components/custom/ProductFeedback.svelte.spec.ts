import { page } from 'vitest/browser';
import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ProductFeedback from './ProductFeedback.svelte';

it('sends a review rating and chosen reason without including the entry', async () => {
	const id = crypto.randomUUID();
	const fetch = vi.fn(async (_url: string, _request: RequestInit) =>
		Response.json({ success: true })
	);
	vi.stubGlobal('fetch', fetch);
	try {
		await render(ProductFeedback, { props: { context: 'review', reviewId: id } });
		await page.getByRole('button', { name: 'Partly' }).click();
		await page.getByRole('combobox', { name: 'What did we miss?' }).selectOptions('wrong_date');
		await page.getByRole('button', { name: 'Send feedback' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('Thanks for the feedback.');
		expect(
			fetch.mock.calls.map(([url, request]) => [url, JSON.parse(String(request.body))])
		).toEqual([
			['/api/product-insights', { action: 'review_shown' }],
			[
				'/api/product-insights',
				{
					action: 'feedback',
					id,
					context: 'review',
					rating: 'partly',
					reason: 'wrong_date',
					note: ''
				}
			]
		]);
	} finally {
		vi.unstubAllGlobals();
	}
});
