import { describe, expect, it } from 'vitest';
import { distanceKm } from './geo.ts';
import { scatterInCities } from './scatter.ts';

const innopolis = { lat: 55.753686, lng: 48.743306 };
const kazan = { lat: 55.7908, lng: 49.1144 };

const items = [
	{ key: 'user:1', ...innopolis, label: 'one' },
	{ key: 'user:2', ...innopolis, label: 'two' },
	{ key: 'user:3', ...innopolis, label: 'three' },
	{ key: 'event:1', ...kazan, label: 'event' }
];

describe('scatterInCities', () => {
	it('returns an empty list for empty input', () => {
		expect(scatterInCities([])).toEqual([]);
	});

	it('keeps all items and their extra fields', () => {
		const result = scatterInCities(items);
		expect(result).toHaveLength(items.length);
		expect(result.map((r) => r.key).sort()).toEqual(items.map((i) => i.key).sort());
		expect(result.find((r) => r.key === 'user:1')?.label).toBe('one');
	});

	it('is deterministic for the same input and order-independent', () => {
		const first = scatterInCities(items);
		expect(scatterInCities(items)).toEqual(first);

		const reversed = scatterInCities([...items].reverse());
		for (const item of items) {
			expect(reversed.find((r) => r.key === item.key)).toEqual(
				first.find((r) => r.key === item.key)
			);
		}
	});

	it('keeps each item inside a small disk around its city', () => {
		const result = scatterInCities(items);
		for (const item of items) {
			const moved = result.find((r) => r.key === item.key)!;
			const center = { name: item.key, lat: item.lat, lng: item.lng };
			const movedCity = { name: item.key, lat: moved.lat, lng: moved.lng };
			// Innopolis is tiny, Kazan is a large city; both stay within ~1.2 km of the center
			expect(distanceKm(center, movedCity)).toBeLessThan(1.2);
		}
		const innopolisCenter = { name: 'Innopolis', ...innopolis };
		const innopolisItems = result.filter((r) => r.key.startsWith('user:'));
		for (const moved of innopolisItems) {
			expect(
				distanceKm(innopolisCenter, { name: moved.key, lat: moved.lat, lng: moved.lng })
			).toBeLessThan(0.1);
		}
	});

	it('gives members of the same city distinct positions', () => {
		const inCity = scatterInCities(items).filter((r) => r.key.startsWith('user:'));
		const positions = new Set(inCity.map((r) => `${r.lat},${r.lng}`));
		expect(positions.size).toBe(inCity.length);
	});

	it('moves a point when the members of its city change', () => {
		const one = scatterInCities([items[0]])[0];
		const withFriend = scatterInCities([items[0], items[1]]).find((r) => r.key === 'user:1')!;
		expect(withFriend.lat).not.toBe(one.lat);
	});

	it('handles cities that are not in the dataset with the default population', () => {
		const unknown = [
			{ key: 'user:9', lat: 12.345, lng: -67.89 },
			{ key: 'user:8', lat: 12.345, lng: -67.89 }
		];
		const result = scatterInCities(unknown);
		expect(result).toHaveLength(2);
		expect(scatterInCities(unknown)).toEqual(result);
		const center = { name: 'center', lat: 12.345, lng: -67.89 };
		for (const moved of result) {
			expect(distanceKm(center, { name: moved.key, lat: moved.lat, lng: moved.lng })).toBeLessThan(
				0.3
			);
		}
	});
});
