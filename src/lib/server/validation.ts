import { z } from 'zod';

/** Calendar date, `YYYY-MM-DD`. */
export const day = /^\d{4}-\d{2}-\d{2}$/;
/** Date and time from a `datetime-local` input, `YYYY-MM-DDTHH:mm`. */
export const dateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export type FormValues = Record<string, string | string[]>;

/** FormData as a plain object; a field sent more than once becomes an array. */
export function formValues(fd: FormData): FormValues {
	const values: FormValues = {};
	for (const key of new Set(fd.keys())) {
		const all = fd.getAll(key).filter((v): v is string => typeof v === 'string');
		values[key] = all.length > 1 ? all : (all[0] ?? '');
	}
	return values;
}

/** Raw value of a form field, for echoing typed input back after a validation error. */
export const asString = (value: FormValues[string] | undefined) =>
	typeof value === 'string' ? value : '';

type Parsed<S extends z.ZodType> =
	| { ok: true; data: z.output<S>; values: FormValues }
	| { ok: false; error: string; values: FormValues };

/** Validates form data with a zod schema; the first issue message is ready for `fail(400, …)`. */
export function parseForm<S extends z.ZodType>(fd: FormData, schema: S): Parsed<S> {
	const values = formValues(fd);
	const result = schema.safeParse(values);
	return result.success
		? { ok: true, data: result.data, values }
		: { ok: false, error: result.error.issues[0]?.message ?? 'Invalid input', values };
}

/** One validated field, undefined when it is missing or invalid. */
export const value = <S extends z.ZodType>(fd: FormData, key: string, schema: S) =>
	schema.safeParse(formValues(fd)[key]).data as z.output<S> | undefined;

/** Trimmed text capped at `max`; blank becomes null. */
export const text = (max = 200) =>
	z
		.string()
		.trim()
		.default('')
		.transform((v) => v.slice(0, max) || null);

/** Text that must be filled in. */
export const required = (max: number, message: string) =>
	text(max).refine((v): v is string => v !== null, message);

/** Whole number; blank or invalid becomes null. */
export const integer = z
	.preprocess(
		(v) => (typeof v === 'string' && v.trim() ? Number(v) : null),
		z.number().int().nullable()
	)
	.catch(null);

/** Checkbox or hidden switch value. */
export const checkbox = z.preprocess((v) => v === 'on' || v === '1' || v === 'true', z.boolean());

/** Repeated field (a checkbox group, a multi-select) as an array; a single value counts as one item. */
export const list = <S extends z.ZodType>(item: S) =>
	z.preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(item));

/** Trimmed, lowercased email address. */
export const email = z.preprocess(
	(v) => (typeof v === 'string' ? v : ''),
	z
		.string()
		.trim()
		.toLowerCase()
		.regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Enter a valid email')
);

/** One of the allowed values; anything else becomes the fallback. */
export const oneOf = <const T extends readonly string[], F extends T[number] | null = null>(
	values: T,
	fallback: F = null as F
) =>
	z
		.string()
		.trim()
		.default('')
		.transform((v) => ((values as readonly string[]).includes(v) ? (v as T[number]) : fallback));

const absoluteUrl = (value: string) => {
	try {
		const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
		return /^https?:$/.test(url.protocol) ? url.href : null;
	} catch {
		return null;
	}
};

/** http(s) link; "example.com/x" becomes "https://example.com/x", blank becomes null. */
export const httpUrl = (max = 300, message = 'Enter a valid http(s) link') =>
	z
		.string()
		.trim()
		.default('')
		.refine((v) => v === '' || (absoluteUrl(v)?.length ?? Infinity) <= max, message)
		.transform((v) => (v ? absoluteUrl(v) : null));

const cityFields = {
	locationName: required(200, 'Pick a city from the list'),
	locationLat: z.coerce.number().catch(0),
	locationLng: z.coerce.number().catch(0)
};

/** City picked with the CityPicker hidden inputs. */
export const city = z
	.object(cityFields)
	.transform(({ locationName, locationLat, locationLng }) => ({
		name: locationName,
		lat: locationLat,
		lng: locationLng
	}));

/** Same, but without a city the value is null (the home location may be cleared). */
export const optionalCity = z
	.object({ ...cityFields, locationName: text(200) })
	.transform(({ locationName, locationLat, locationLng }) =>
		locationName ? { name: locationName, lat: locationLat, lng: locationLng } : null
	);

/** `YYYY` or `YYYY-MM` from a year and an optional month, null for an invalid year. */
export const yearMonth = (year: number | null, month: number | null) => {
	if (year === null || year < 1950 || year > new Date().getFullYear() + 10) return null;
	return month === null || month < 1 || month > 12
		? String(year)
		: `${year}-${String(month).padStart(2, '0')}`;
};
