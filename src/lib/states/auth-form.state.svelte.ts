import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { authClient } from '#lib/auth-client.js';

export function createAuthFormState() {
	const model = $state({
		name: '',
		email: '',
		code: '',
		step: 'email' as 'email' | 'code' | 'link',
		busy: false,
		message: ''
	});
	async function run(action: () => Promise<void>) {
		if (model.busy) return;
		model.busy = true;
		model.message = '';
		try {
			await action();
		} catch (error) {
			model.message = error instanceof Error ? error.message : 'Could not sign in. Try again.';
		} finally {
			model.busy = false;
		}
	}
	function send(method: 'link' | 'code') {
		return run(async () => {
			const email = model.email.trim();
			const result =
				method === 'link'
					? await authClient.signIn.magicLink({
							email,
							name: model.name.trim() || undefined,
							callbackURL: '/',
							errorCallbackURL: '/login'
						})
					: await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
			if (result.error) throw new Error(result.error.message || 'Could not send the email.');
			model.step = method;
		});
	}
	function verify() {
		return run(async () => {
			const result = await authClient.signIn.emailOtp({
				email: model.email.trim(),
				otp: model.code,
				name: model.name.trim() || undefined
			});
			if (result.error) throw new Error(result.error.message || 'Could not verify that code.');
			await goto(resolve('/(app)'), { refreshAll: true });
		});
	}
	function google() {
		return run(async () => {
			const result = await authClient.signIn.social({
				provider: 'google',
				callbackURL: '/',
				errorCallbackURL: '/login'
			});
			if (result.error) throw new Error(result.error.message || 'Could not start Google sign-in.');
		});
	}
	function editEmail() {
		model.code = '';
		model.step = 'email';
		model.message = '';
	}
	return { model, send, verify, google, editEmail };
}
