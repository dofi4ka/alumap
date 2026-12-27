import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	distanceKm,
	durationExpiresAt,
	effectiveLocation,
	homeLocation,
	isTemporaryActive,
	MAX_TEMPORARY_DAYS,
	normalizeCityName,
	parseDuration,
	temporaryLocation,
	type UserLocationFields
} from './geo.ts';

const baseUser = (overrides: Partial<UserLocationFields> = {}): UserLocationFields => ({
	locationName: null,
	locationLat: null,
	locationLng: null,
	temporaryLocationName: null,
	temporaryLocationLat: null,
	temporaryLocationLng: null,
	temporaryLocationExpiresAt: null,
	...overrides
});

describe('distanceKm', () => {
	it('returns zero for the same point and is symmetric', () => {
		const kazan = { name: 'Kazan', lat: 55.7963, lng: 49.1088 };
		expect(distanceKm(kazan, kazan)).toBeCloseTo(0, 6);
		const moscow = { name: 'Moscow', lat: 55.7558, lng: 37.6173 };
		expect(distanceKm(kazan, moscow)).toBeCloseTo(distanceKm(moscow, kazan), 6);
	});

	it('measures known distances within a reasonable tolerance', () => {
		const moscow = { name: 'Moscow', lat: 55.7558, lng: 37.6173 };
		const spb = { name: 'Saint Petersburg', lat: 59.9343, lng: 30.3351 };
		expect(distanceKm(moscow, spb)).toBeGreaterThan(620);
		expect(distanceKm(moscow, spb)).toBeLessThan(650);

		const equatorA = { name: 'A', lat: 0, lng: 0 };
		const equatorB = { name: 'B', lat: 1, lng: 0 };
		expect(distanceKm(equatorA, equatorB)).toBeGreaterThan(110);
		expect(distanceKm(equatorA, equatorB)).toBeLessThan(112);
	});

	it('handles antipodal points without NaN', () => {
		const d = distanceKm({ name: 'A', lat: 0, lng: 0 }, { name: 'B', lat: 0, lng: 180 });
		expect(Number.isFinite(d)).toBe(true);
		expect(d).toBeCloseTo(20015, 0);
	});
});

describe('normalizeCityName', () => {
	it('lowercases, trims and strips diacritics', () => {
		expect(normalizeCityName('  MÜNCHEN  ')).toBe('munchen');
		expect(normalizeCityName('São Paulo')).toBe('sao paulo');
		expect(normalizeCityName('Nizhny Novgorod')).toBe('nizhny novgorod');
	});
});

describe('isTemporaryActive', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('is true only while the expiry is in the future', () => {
		expect(isTemporaryActive({ temporaryLocationExpiresAt: null })).toBe(false);
		expect(
			isTemporaryActive({ temporaryLocationExpiresAt: new Date('2026-06-15T12:00:00Z') })
		).toBe(false);
		expect(
			isTemporaryActive({ temporaryLocationExpiresAt: new Date('2026-06-15T12:00:01Z') })
		).toBe(true);
		expect(
			isTemporaryActive({ temporaryLocationExpiresAt: new Date('2026-06-15T11:59:59Z') })
		).toBe(false);
	});
});

describe('effectiveLocation', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	const home = {
		locationName: 'Kazan',
		locationLat: 55.79,
		locationLng: 49.12
	};
	const temporary = {
		temporaryLocationName: 'Berlin',
		temporaryLocationLat: 52.52,
		temporaryLocationLng: 13.405
	};

	it('returns null without any location', () => {
		expect(effectiveLocation(baseUser())).toBeNull();
	});

	it('returns the home city when no temporary location is active', () => {
		expect(effectiveLocation(baseUser(home))).toEqual({
			name: 'Kazan',
			lat: 55.79,
			lng: 49.12,
			temporary: false,
			expiresAt: null
		});
	});

	it('shadows the home city while a temporary location is active', () => {
		const expiresAt = new Date('2026-07-01T12:00:00Z');
		expect(
			effectiveLocation(baseUser({ ...home, ...temporary, temporaryLocationExpiresAt: expiresAt }))
		).toEqual({
			name: 'Berlin',
			lat: 52.52,
			lng: 13.405,
			temporary: true,
			expiresAt
		});
	});

	it('falls back to home after the temporary location expires', () => {
		const result = effectiveLocation(
			baseUser({
				...home,
				...temporary,
				temporaryLocationExpiresAt: new Date('2026-06-15T11:59:59Z')
			})
		);
		expect(result).toMatchObject({ name: 'Kazan', temporary: false, expiresAt: null });
	});

	it('falls back to home when a temporary location has incomplete coordinates', () => {
		const result = effectiveLocation(
			baseUser({
				...home,
				temporaryLocationName: 'Berlin',
				temporaryLocationExpiresAt: new Date('2026-07-01T12:00:00Z')
			})
		);
		expect(result).toMatchObject({ name: 'Kazan', temporary: false });
	});
});

describe('homeLocation and temporaryLocation', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('returns only the home city when it is complete', () => {
		const user = baseUser({ locationName: 'Kazan', locationLat: 55.79, locationLng: 49.12 });
		expect(homeLocation(user)).toEqual({ name: 'Kazan', lat: 55.79, lng: 49.12 });
		expect(homeLocation(baseUser({ locationName: 'Kazan' }))).toBeNull();
	});

	it('returns the temporary city only while it is active and complete', () => {
		const temp = {
			temporaryLocationName: 'Berlin',
			temporaryLocationLat: 52.52,
			temporaryLocationLng: 13.405
		};
		expect(
			temporaryLocation(
				baseUser({ ...temp, temporaryLocationExpiresAt: new Date('2026-07-01T12:00:00Z') })
			)
		).toEqual({ name: 'Berlin', lat: 52.52, lng: 13.405 });
		expect(
			temporaryLocation(
				baseUser({ ...temp, temporaryLocationExpiresAt: new Date('2026-06-01T12:00:00Z') })
			)
		).toBeNull();
		expect(
			temporaryLocation(
				baseUser({
					temporaryLocationName: 'Berlin',
					temporaryLocationExpiresAt: new Date('2026-07-01T12:00:00Z')
				})
			)
		).toBeNull();
	});
});

describe('parseDuration', () => {
	it('parses days, weeks and months', () => {
		expect(parseDuration('14d')).toEqual({ days: 14, label: '14 days' });
		expect(parseDuration('1d')).toEqual({ days: 1, label: '1 day' });
		expect(parseDuration(' 3W ')).toEqual({ days: 21, label: '3 weeks' });
		expect(parseDuration('2m')).toEqual({ days: 60, label: '2 months' });
		expect(parseDuration('1M')).toEqual({ days: 30, label: '1 month' });
		expect(parseDuration('1 d')).toEqual({ days: 1, label: '1 day' });
	});

	it('caps durations at roughly a year', () => {
		expect(MAX_TEMPORARY_DAYS).toBe(366);
		expect(parseDuration('366d')).toEqual({ days: 366, label: '366 days' });
		expect(parseDuration('367d')).toBeNull();
		expect(parseDuration('53w')).toBeNull();
		expect(parseDuration('13m')).toBeNull();
	});

	it('rejects malformed and non-positive values', () => {
		for (const input of ['', '0d', 'abc', '1y', '1.5d', '-1d', '10000d']) {
			expect(parseDuration(input), input).toBeNull();
		}
	});
});

describe('durationExpiresAt', () => {
	it('adds days and weeks to the starting date', () => {
		const from = new Date(2026, 0, 10, 9, 30);
		expect(durationExpiresAt('14d', from)).toEqual(new Date(2026, 0, 24, 9, 30));
		expect(durationExpiresAt('3w', from)).toEqual(new Date(2026, 0, 31, 9, 30));
	});

	it('adds calendar months and clamps to the last day of the month', () => {
		expect(durationExpiresAt('1m', new Date(2026, 0, 31, 12))).toEqual(new Date(2026, 1, 28, 12));
		expect(durationExpiresAt('2m', new Date(2026, 0, 31, 12))).toEqual(new Date(2026, 2, 31, 12));
		expect(durationExpiresAt('1m', new Date(2024, 0, 31, 12))).toEqual(new Date(2024, 1, 29, 12));
		expect(durationExpiresAt('2m', new Date(2026, 11, 31, 12))).toEqual(new Date(2027, 1, 28, 12));
	});

	it('returns null for invalid durations', () => {
		expect(durationExpiresAt('soon')).toBeNull();
		expect(durationExpiresAt('0d')).toBeNull();
	});
});
