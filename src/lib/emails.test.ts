import { describe, expect, it } from 'vitest';
import { isAlumniEmail } from './emails.ts';

describe('isAlumniEmail', () => {
	it('accepts Innopolis University addresses', () => {
		expect(isAlumniEmail('ada@innopolis.university')).toBe(true);
		expect(isAlumniEmail('ada@innopolis.ru')).toBe(true);
		expect(isAlumniEmail('  ada@innopolis.university  ')).toBe(true);
		expect(isAlumniEmail('ADA@INNOPOLIS.RU')).toBe(true);
	});

	it('rejects other addresses that merely mention Innopolis', () => {
		expect(isAlumniEmail('ada@innopolis.com')).toBe(false);
		expect(isAlumniEmail('innopolis.university@gmail.com')).toBe(false);
		expect(isAlumniEmail('ada@sub.innopolis.ru')).toBe(false);
		expect(isAlumniEmail('')).toBe(false);
	});
});
