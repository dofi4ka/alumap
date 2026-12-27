import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
	asString,
	checkbox,
	city,
	dateTime,
	day,
	email,
	formValues,
	httpUrl,
	integer,
	list,
	oneOf,
	optionalCity,
	parseForm,
	required,
	text,
	value,
	yearMonth
} from './validation.ts';

const form = (entries: [string, string][]) => {
	const fd = new FormData();
	for (const [key, val] of entries) fd.append(key, val);
	return fd;
};

describe('date patterns', () => {
	it('matches calendar dates', () => {
		expect(day.test('2026-12-27')).toBe(true);
		expect(day.test('2026-12-27T10:00')).toBe(false);
		expect(day.test('27.12.2026')).toBe(false);
	});

	it('matches datetime-local input values', () => {
		expect(dateTime.test('2026-12-27T10:30')).toBe(true);
		expect(dateTime.test('2026-12-27')).toBe(false);
		expect(dateTime.test('2026-12-27T10:30:00')).toBe(false);
	});
});

describe('formValues', () => {
	it('returns a plain object with single values as strings', () => {
		expect(
			formValues(
				form([
					['name', 'Ada'],
					['age', '36']
				])
			)
		).toEqual({
			name: 'Ada',
			age: '36'
		});
	});

	it('turns repeated fields into arrays', () => {
		expect(
			formValues(
				form([
					['tag', 'a'],
					['name', 'Ada'],
					['tag', 'b']
				])
			)
		).toEqual({
			tag: ['a', 'b'],
			name: 'Ada'
		});
	});

	it('returns an empty object for an empty form', () => {
		expect(formValues(new FormData())).toEqual({});
	});
});

describe('asString', () => {
	it('returns strings and blanks out arrays or missing values', () => {
		expect(asString('hello')).toBe('hello');
		expect(asString(['a', 'b'])).toBe('');
		expect(asString(undefined)).toBe('');
	});
});

describe('parseForm', () => {
	const schema = z.object({
		name: required(10, 'Name is required'),
		age: integer
	});

	it('parses valid form data and echoes the raw values', () => {
		const fd = form([
			['name', '  Ada  '],
			['age', '36']
		]);
		expect(parseForm(fd, schema)).toEqual({
			ok: true,
			data: { name: 'Ada', age: 36 },
			values: { name: '  Ada  ', age: '36' }
		});
	});

	it('returns the first validation message and the raw values', () => {
		const fd = form([
			['name', '   '],
			['age', 'not a number']
		]);
		expect(parseForm(fd, schema)).toEqual({
			ok: false,
			error: 'Name is required',
			values: { name: '   ', age: 'not a number' }
		});
	});

	it('returns the first issue when several fields are missing', () => {
		const result = parseForm(new FormData(), z.object({ first: z.string(), second: z.string() }));
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error).toContain('expected string');
	});
});

describe('value', () => {
	it('returns the parsed value or undefined', () => {
		const fd = form([
			['age', '36'],
			['bad', 'x']
		]);
		expect(value(fd, 'age', integer)).toBe(36);
		expect(value(fd, 'missing', z.string())).toBeUndefined();
		expect(value(fd, 'missing', integer)).toBeNull();
		expect(value(fd, 'missing', email)).toBeUndefined();
		expect(value(fd, 'bad', email)).toBeUndefined();
		expect(value(form([['mail', ' Ada@Example.com ']]), 'mail', email)).toBe('ada@example.com');
	});
});

describe('text and required', () => {
	const short = text(5);

	it('trims, caps the length and turns blank into null', () => {
		expect(short.parse('  hello world  ')).toBe('hello');
		expect(short.parse('   ')).toBeNull();
		expect(short.parse(undefined)).toBeNull();
	});

	it('keeps non-blank values and reports the custom message', () => {
		const name = required(5, 'Name is required');
		expect(name.parse(' Ada ')).toBe('Ada');
		expect(name.safeParse('   ').success).toBe(false);
		if (!name.safeParse('   ').success) {
			expect(name.safeParse('   ').error?.issues[0]?.message).toBe('Name is required');
		}
		expect(name.safeParse(undefined).success).toBe(false);
	});
});

describe('integer', () => {
	it('parses whole numbers and blanks out invalid values', () => {
		expect(integer.parse('42')).toBe(42);
		expect(integer.parse(' 7 ')).toBe(7);
		expect(integer.parse('-3')).toBe(-3);
		expect(integer.parse('')).toBeNull();
		expect(integer.parse('abc')).toBeNull();
		expect(integer.parse('1.5')).toBeNull();
		expect(integer.parse(undefined)).toBeNull();
	});
});

describe('checkbox', () => {
	it('recognises checked values', () => {
		for (const v of ['on', '1', 'true']) expect(checkbox.parse(v)).toBe(true);
		for (const v of ['off', '0', 'false', '', undefined]) expect(checkbox.parse(v)).toBe(false);
	});
});

describe('list', () => {
	const tags = list(z.string());

	it('turns missing and single values into arrays', () => {
		expect(tags.parse(undefined)).toEqual([]);
		expect(tags.parse('one')).toEqual(['one']);
		expect(tags.parse(['one', 'two'])).toEqual(['one', 'two']);
	});
});

describe('email', () => {
	it('trims and lowercases valid addresses', () => {
		expect(email.parse('  Ada@Example.COM ')).toBe('ada@example.com');
	});

	it('rejects malformed addresses with a clear message', () => {
		const result = email.safeParse('not-an-email');
		expect(result.success).toBe(false);
		if (!result.success) expect(result.error.issues[0]?.message).toBe('Enter a valid email');
		expect(email.safeParse('a@b').success).toBe(false);
		expect(email.safeParse('a b@c.com').success).toBe(false);
	});
});

describe('oneOf', () => {
	const status = oneOf(['draft', 'published'] as const, 'draft');

	it('accepts allowed values after trimming', () => {
		expect(status.parse(' published ')).toBe('published');
		expect(status.parse('draft')).toBe('draft');
	});

	it('uses the fallback for anything else', () => {
		expect(status.parse('archived')).toBe('draft');
		expect(status.parse('')).toBe('draft');
		expect(oneOf(['a', 'b']).parse('c')).toBeNull();
	});
});

describe('httpUrl', () => {
	const link = httpUrl(50);

	it('normalizes naked domains and keeps http(s) links', () => {
		expect(link.parse('example.com/x')).toBe('https://example.com/x');
		expect(link.parse('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
		expect(link.parse('http://example.com')).toBe('http://example.com/');
	});

	it('turns blank into null', () => {
		expect(link.parse('')).toBeNull();
		expect(link.parse(undefined)).toBeNull();
	});

	it('rejects too-long and non-http links', () => {
		expect(link.safeParse('https://example.com/' + 'a'.repeat(60)).success).toBe(false);
		expect(link.safeParse('not a url').success).toBe(false);
	});
});

describe('city and optionalCity', () => {
	const cityForm = (name: string, lat = '55.75', lng = '48.74') =>
		form([
			['locationName', name],
			['locationLat', lat],
			['locationLng', lng]
		]);

	it('parses a required city', () => {
		const values = formValues(cityForm('Innopolis'));
		expect(city.parse(values)).toEqual({ name: 'Innopolis', lat: 55.75, lng: 48.74 });
	});

	it('requires a city name', () => {
		const result = city.safeParse({ locationName: '', locationLat: '1', locationLng: '2' });
		expect(result.success).toBe(false);
	});

	it('allows an optional city to be cleared', () => {
		expect(optionalCity.parse({ locationName: '', locationLat: '0', locationLng: '0' })).toBeNull();
		expect(
			optionalCity.parse({ locationName: 'Kazan', locationLat: '55.79', locationLng: '49.12' })
		).toEqual({ name: 'Kazan', lat: 55.79, lng: 49.12 });
	});
});

describe('yearMonth', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('formats a year with an optional padded month', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date(2026, 5, 15, 12));
		expect(yearMonth(2024, null)).toBe('2024');
		expect(yearMonth(2024, 3)).toBe('2024-03');
		expect(yearMonth(2024, 12)).toBe('2024-12');
	});

	it('drops invalid months and out-of-range years', () => {
		expect(yearMonth(2024, 0)).toBe('2024');
		expect(yearMonth(2024, 13)).toBe('2024');
		expect(yearMonth(null, 1)).toBeNull();
		expect(yearMonth(1949, 1)).toBeNull();
		expect(yearMonth(2037, 1)).toBeNull();
		expect(yearMonth(2036, 1)).toBe('2036-01');
	});
});
