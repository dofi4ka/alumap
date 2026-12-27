import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node',
		coverage: {
			provider: 'v8',
			reporter: ['text', 'lcov'],
			reportsDirectory: 'coverage',
			include: [
				'src/lib/*.ts',
				'src/lib/server/cities.ts',
				'src/lib/server/geo.ts',
				'src/lib/server/ids.ts',
				'src/lib/server/rich-text.ts',
				'src/lib/server/scatter.ts',
				'src/lib/server/user-codes.ts',
				'src/lib/server/validation.ts'
			],
			exclude: ['src/lib/images.ts'],
			thresholds: {
				statements: 90,
				branches: 85,
				functions: 90,
				lines: 90
			}
		}
	}
});
