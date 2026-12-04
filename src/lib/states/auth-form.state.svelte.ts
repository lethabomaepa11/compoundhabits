import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { authClient } from '#lib/auth-client.js';

export function createAuthFormState(props: () => { signup: boolean }) {
	const model = $state({
		name: '',
		email: '',
		password: '',
		busy: false,
		message: '',
		showPassword: false
	});

	const signup = $derived(props().signup);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (model.busy) return;
		model.busy = true;
		model.message = '';
		try {
			const credentials = { email: model.email.trim(), password: model.password };
			const result = signup
				? await authClient.signUp.email({ ...credentials, name: model.name.trim() })
				: await authClient.signIn.email(credentials);
			if (result.error)
				throw new Error(result.error.message || 'Something went wrong. Please try again.');
			await goto(resolve('/(app)'), { refreshAll: true });
		} catch (error) {
			model.message =
				error instanceof Error
					? error.message
					: 'We couldn’t connect. Your details are still here; try again.';
		} finally {
			model.busy = false;
		}
	}
	return {
		submit,
		get name() {
			return model.name;
		},
		set name(value: typeof model.name) {
			model.name = value;
		},
		get email() {
			return model.email;
		},
		set email(value: typeof model.email) {
			model.email = value;
		},
		get password() {
			return model.password;
		},
		set password(value: typeof model.password) {
			model.password = value;
		},
		get busy() {
			return model.busy;
		},
		set busy(value: typeof model.busy) {
			model.busy = value;
		},
		get message() {
			return model.message;
		},
		set message(value: typeof model.message) {
			model.message = value;
		},
		get showPassword() {
			return model.showPassword;
		},
		set showPassword(value: typeof model.showPassword) {
			model.showPassword = value;
		}
	};
}
