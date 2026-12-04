import { afterEach, expect, it, vi } from 'vitest';
import { structuredAi } from './structured-ai.js';

const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock('groq-sdk', () => ({
	default: class {
		chat = { completions: { create } };
	}
}));
vi.mock('#lib/server/env.js', () => ({
	env: { GROQ_API_KEY: 'test', GEMINI_API_KEY: 'test', GEMINI_MODEL: 'configured' }
}));

afterEach(() => vi.unstubAllGlobals());

it('switches providers in the same request and skips a rate-limited provider for the next request', async () => {
	create.mockRejectedValue({ status: 429 });
	const alternate = vi.fn(async () =>
		Response.json({
			candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"value":"ready"}' }] } }]
		})
	);
	vi.stubGlobal('fetch', alternate);
	const request = {
		task: 'test',
		instructions: 'Return JSON',
		input: 'test',
		parse: (value: unknown) => value
	};
	await expect(structuredAi(request)).resolves.toEqual({ value: 'ready' });
	await expect(structuredAi(request)).resolves.toEqual({ value: 'ready' });
	expect(create).toHaveBeenCalledTimes(1);
	expect(alternate).toHaveBeenCalledTimes(2);
});
