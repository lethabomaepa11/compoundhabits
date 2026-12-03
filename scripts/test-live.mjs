import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const result = spawnSync(
	process.execPath,
	[
		fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url)),
		'run',
		'--project',
		'server',
		'src/lib/server/habits.live.spec.ts'
	],
	{ stdio: 'inherit', env: { ...process.env, LIVE_TESTS: '1' } }
);
process.exitCode = result.status ?? 1;
