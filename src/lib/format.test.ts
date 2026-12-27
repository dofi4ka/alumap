import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	employmentTypes,
	formatCost,
	formatDay,
	formatDuration,
	formatEventDate,
	formatMonth,
	isPastEvent,
	locationTypes,
	monthNames
} from './format.ts';

describe('monthNames', () => {
	it('lists all twelve month names in order', () => {
		expect(monthNames).toHaveLength(12);
		expect(monthNames[0]).toBe('January');
		expect(monthNames[11]).toBe('December');
	});
});

describe('formatMonth', () => {
	it('keeps a year-only date as is', () => {
		expect(formatMonth('2024')).toBe('2024');
	});

	it('formats a year-month date as an abbreviated month and year', () => {
		expect(formatMonth('2024-01')).toBe('Jan 2024');
		expect(formatMonth('2024-12')).toBe('Dec 2024');
	});
});

describe('formatDuration', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 5, 15, 12));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('formats years, months and their combination', () => {
		expect(formatDuration('2024-01', '2024-12')).toBe('1 yr');
		expect(formatDuration('2024-01', '2025-12')).toBe('2 yrs');
		expect(formatDuration('2024-01', '2024-01')).toBe('1 mo');
		expect(formatDuration('2024-01', '2024-03')).toBe('3 mos');
		expect(formatDuration('2024-01', '2026-01')).toBe('2 yrs 1 mo');
	});

	it('counts a year-only end date through December', () => {
		expect(formatDuration('2024-06', '2025')).toBe('1 yr 7 mos');
		expect(formatDuration('2024', '2024')).toBe('1 yr');
	});

	it('uses the current month when end is null', () => {
		expect(formatDuration('2025', null)).toBe('1 yr 6 mos');
		expect(formatDuration('2026-06', null)).toBe('1 mo');
	});

	it('never returns less than one month', () => {
		expect(formatDuration('2027-01', null)).toBe('1 mo');
	});
});

describe('formatEventDate', () => {
	it('formats venue-local date and time without timezone conversion', () => {
		expect(formatEventDate('2026-05-23T11:00')).toBe('Sat, May 23, 2026 - 11:00');
		expect(formatEventDate('2026-01-01T00:00')).toBe('Thu, Jan 1, 2026 - 00:00');
	});
});

describe('isPastEvent', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('treats events older than a day as past', () => {
		expect(isPastEvent('2026-06-13T11:59')).toBe(true);
		expect(isPastEvent('2026-06-14T11:00')).toBe(true);
	});

	it('keeps a full day of slack for venue-local times', () => {
		expect(isPastEvent('2026-06-14T13:00')).toBe(false);
		expect(isPastEvent('2026-06-15T11:00')).toBe(false);
		expect(isPastEvent('2026-06-16T09:00')).toBe(false);
	});
});

describe('formatCost', () => {
	it('shows Free for null and zero', () => {
		expect(formatCost(null)).toBe('Free');
		expect(formatCost(0)).toBe('Free');
	});

	it('formats prices in rubles with Russian digit grouping', () => {
		expect(formatCost(1500)).toMatch(/^1\s500\s₽$/);
	});
});

describe('formatDay', () => {
	it('formats a date as day, abbreviated month and year', () => {
		expect(formatDay(new Date(2026, 11, 12, 12))).toBe('Dec 12, 2026');
		expect(formatDay(new Date(2026, 0, 5, 12))).toBe('Jan 5, 2026');
	});
});

describe('label maps', () => {
	it('maps location types to labels', () => {
		expect(locationTypes).toEqual({ onsite: 'On-site', hybrid: 'Hybrid', remote: 'Remote' });
	});

	it('maps employment types to labels', () => {
		expect(employmentTypes['full-time']).toBe('Full-time');
		expect(employmentTypes['self-employed']).toBe('Self-employed');
		expect(Object.keys(employmentTypes)).toHaveLength(6);
	});
});
