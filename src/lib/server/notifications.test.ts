import { describe, expect, it } from 'vitest';
import { movementMessage, type MovementKind } from './notifications.ts';

const actor = { firstName: 'Ada', lastName: 'Lovelace', nanoId: 'ada123' };
const city = { name: 'Berlin', lat: 52.52, lng: 13.405 };

describe('movementMessage', () => {
	it('describes a new appearance', () => {
		expect(movementMessage(actor, 'appeared', city, null)).toBe(
			'Ada Lovelace joined Alumap in Berlin.'
		);
	});

	it('describes a move and notes a nearby followed city', () => {
		expect(movementMessage(actor, 'moved', city, null)).toBe('Ada Lovelace moved to Berlin.');
		expect(movementMessage(actor, 'moved', city, 'Potsdam')).toBe(
			'Ada Lovelace moved to Berlin (near Potsdam).'
		);
	});

	it('describes a temporary stay with or without a duration', () => {
		const cases: [MovementKind, string | undefined, string][] = [
			['temporary', '3 weeks', 'Ada Lovelace moved to Berlin for 3 weeks.'],
			['temporary', undefined, 'Ada Lovelace is temporarily in Berlin.']
		];
		for (const [kind, duration, expected] of cases) {
			expect(movementMessage(actor, kind, city, null, duration)).toBe(expected);
		}
	});

	it('includes the near-city note for temporary stays too', () => {
		expect(movementMessage(actor, 'temporary', city, 'Potsdam', '2 days')).toBe(
			'Ada Lovelace moved to Berlin (near Potsdam) for 2 days.'
		);
	});
});
