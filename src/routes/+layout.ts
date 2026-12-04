import { inject } from '@vercel/analytics';
import { browser, dev } from '$app/env';

if (browser) {
	inject({ mode: dev ? 'development' : 'production' });
}
