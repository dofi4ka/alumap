import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	iuStatus,
	iuStatusLabel,
	isValidGraduationYear,
	MIN_GRADUATION_YEAR,
	maxGraduationYear
} from './iu-status.ts';

describe('isValidGraduationYear', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('accepts years from 2014 to four years in the future', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 5, 15, 12));
		expect(maxGraduationYear()).toBe(2030);
		expect(MIN_GRADUATION_YEAR).toBe(2014);
		expect(isValidGraduationYear(null)).toBe(false);
		expect(isValidGraduationYear(2013)).toBe(false);
		expect(isValidGraduationYear(2014)).toBe(true);
		expect(isValidGraduationYear(2030)).toBe(true);
		expect(isValidGraduationYear(2031)).toBe(false);
	});
});

describe('iuStatus', () => {
	it('is a friend without a verified Innopolis email', () => {
		expect(iuStatus({ ssoEmail: null, graduationYear: 2026 })).toBe('friend');
		expect(iuStatus({ ssoEmail: null, graduationYear: null })).toBe('friend');
	});

	it('is an alumnus when the graduation year is unknown', () => {
		expect(iuStatus({ ssoEmail: 'me@innopolis.university', graduationYear: null })).toBe('alumni');
	});

	it('is a student until August 1 of the graduation year', () => {
		const user = { ssoEmail: 'me@innopolis.university', graduationYear: 2026 };
		expect(iuStatus(user, new Date('2026-07-31T23:59:59Z'))).toBe('student');
		expect(iuStatus(user, new Date('2026-08-01T00:00:00Z'))).toBe('alumni');
		expect(iuStatus(user, new Date('2025-01-01T00:00:00Z'))).toBe('student');
	});
});

describe('iuStatusLabel', () => {
	it('labels friends without a year', () => {
		expect(iuStatusLabel('friend', 2026)).toBe('IU Friend');
		expect(iuStatusLabel('friend', null)).toBe('IU Friend');
	});

	it('labels students and alumni with a short graduation year', () => {
		expect(iuStatusLabel('student', 2026)).toBe('IU Student ’26');
		expect(iuStatusLabel('alumni', 2020)).toBe('IU Alumni ’20');
	});

	it('omits the year when it is unknown', () => {
		expect(iuStatusLabel('student', null)).toBe('IU Student');
		expect(iuStatusLabel('alumni', null)).toBe('IU Alumni');
	});
});
