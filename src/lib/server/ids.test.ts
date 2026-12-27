import { describe, expect, it } from 'vitest';
import { publicId } from './ids.ts';

describe('publicId', () => {
	it('returns ten lowercase url-safe characters', () => {
		for (let i = 0; i < 100; i++) {
			expect(publicId()).toMatch(/^[0-9a-z]{10}$/);
		}
	});

	it('does not repeat ids in a small sample', () => {
		const ids = new Set(Array.from({ length: 1000 }, () => publicId()));
		expect(ids.size).toBe(1000);
	});
});
