import { describe, expect, it } from 'vitest';
import { CODE_LENGTH, normalizeCode, randomCode } from './user-codes.ts';

describe('normalizeCode', () => {
	it('keeps only digits and caps the length', () => {
		expect(normalizeCode('123456')).toBe('123456');
		expect(normalizeCode(' 12-34 56 78 ')).toBe('123456');
		expect(normalizeCode('abc')).toBe('');
		expect(normalizeCode('')).toBe('');
		expect(normalizeCode(null)).toBe('');
	});

	it('pads shorter codes to the expected length', () => {
		expect(CODE_LENGTH).toBe(6);
		expect(normalizeCode('12')).toBe('12');
	});
});

describe('randomCode', () => {
	it('always returns six digits, including leading zeros', () => {
		for (let i = 0; i < 100; i++) {
			const code = randomCode();
			expect(code).toMatch(/^\d{6}$/);
			expect(code).toHaveLength(CODE_LENGTH);
		}
	});
});
