import { submitAuthForm } from '#lib/server/auth-form.js';
import type { Actions } from './$types';

export const actions = { default: submitAuthForm('sign-up') } satisfies Actions;
