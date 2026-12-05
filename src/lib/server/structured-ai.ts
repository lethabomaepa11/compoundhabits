import Groq from 'groq-sdk';
import { ZodError } from 'zod';
import { env } from '#lib/server/env.js';

type Provider = 'groq' | 'gemini';
type JsonRequest<T> = {
	task: string;
	preferred?: Provider;
	instructions: string;
	input: unknown;
	parse: (value: unknown) => T;
};

const unavailableUntil: Record<Provider, number> = { groq: 0, gemini: 0 };

class ProviderError extends Error {
	constructor(readonly status: number) {
		super('AI provider request failed');
	}
}

async function fromGroq(instructions: string, input: string) {
	const alternateConfigured = !!(env.GEMINI_API_KEY && env.GEMINI_MODEL);
	const groq = new Groq({
		apiKey: env.GROQ_API_KEY,
		timeout: alternateConfigured ? 7500 : 15000,
		maxRetries: 0
	});
	const response = await groq.chat.completions.create({
		model: env.GROQ_MODEL || 'openai/gpt-oss-20b',
		temperature: 0,
		reasoning_effort: 'low',
		max_completion_tokens: 4096,
		response_format: { type: 'json_object' },
		messages: [
			{ role: 'system', content: instructions },
			{ role: 'user', content: input }
		]
	});
	const choice = response.choices[0];
	if (choice?.finish_reason !== 'stop' || !choice.message.content)
		throw new Error('Incomplete response');
	return JSON.parse(choice.message.content) as unknown;
}

async function fromGemini(instructions: string, input: string) {
	const model = encodeURIComponent(env.GEMINI_MODEL);
	const response = await fetch(
		`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
		{
			method: 'POST',
			headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
			signal: AbortSignal.timeout(8500),
			body: JSON.stringify({
				systemInstruction: { parts: [{ text: instructions }] },
				contents: [{ role: 'user', parts: [{ text: input }] }],
				generationConfig: {
					responseMimeType: 'application/json',
					temperature: 0,
					maxOutputTokens: 4096
				}
			})
		}
	);
	if (!response.ok) throw new ProviderError(response.status);
	const candidate = (await response.json()).candidates?.[0];
	if (candidate?.finishReason !== 'STOP') throw new Error('Incomplete response');
	const text = candidate.content.parts
		.filter((part: { thought?: boolean }) => !part.thought)
		.map((part: { text?: string }) => part.text || '')
		.join('');
	return JSON.parse(text) as unknown;
}

export async function structuredAi<T>(request: JsonRequest<T>): Promise<T> {
	const preferred = request.preferred ?? 'groq';
	const providers: Provider[] = [preferred, preferred === 'groq' ? 'gemini' : 'groq'];
	const input = JSON.stringify(request.input);
	for (const provider of providers) {
		const configured =
			provider === 'groq' ? env.GROQ_API_KEY : env.GEMINI_API_KEY && env.GEMINI_MODEL;
		if (!configured || Date.now() < unavailableUntil[provider]) continue;
		try {
			const generate = provider === 'groq' ? fromGroq : fromGemini;
			return request.parse(await generate(request.instructions, input));
		} catch (cause) {
			const status = (cause as { status?: number } | null)?.status;
			if (status === 429 || status === 402 || status === 503)
				unavailableUntil[provider] = Date.now() + 60_000;
			console.warn('AI attempt failed', {
				task: request.task,
				provider,
				status,
				errorType: cause instanceof Error ? cause.name : undefined,
				issues:
					cause instanceof ZodError
						? cause.issues.map(({ code, path }) => ({ code, field: path.join('.') }))
						: undefined
			});
		}
	}
	throw new Error('AI is temporarily unavailable');
}
