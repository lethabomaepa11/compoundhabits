import { createAuthClient } from 'better-auth/svelte';
import { emailOTPClient, magicLinkClient, phoneNumberClient } from 'better-auth/client/plugins';
export const authClient = createAuthClient({
	plugins: [emailOTPClient(), magicLinkClient(), phoneNumberClient()]
});
