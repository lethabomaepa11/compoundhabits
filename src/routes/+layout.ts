import { injectAnalytics } from '@vercel/analytics/sveltekit';
import { dev } from '$app/env';

injectAnalytics({ mode: dev ? 'development' : 'production' });
