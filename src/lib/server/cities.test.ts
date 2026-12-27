import { describe, expect, it } from 'vitest';
import { nearestCity, populationAt, searchCities } from './cities.ts';

describe('searchCities', () => {
	it('finds the built-in Innopolis city first', () => {
		const [first] = searchCities('Innopolis');
		expect(first).toMatchObject({
			name: 'Innopolis',
			country: 'Russia',
			population: 5000,
			lat: 55.753686,
			lng: 48.743306
		});
	});

	it('ignores case, surrounding whitespace and diacritics', () => {
		expect(searchCities('  INNOPOLIS  ')[0]?.name).toBe('Innopolis');
		expect(searchCities('sao paulo')[0]?.name).toBe('São Paulo');
	});

	it('filters by country after a comma', () => {
		const [first] = searchCities('sao paulo, brazil');
		expect(first?.name).toBe('São Paulo');
		expect(first?.country).toBe('Brazil');
		expect(searchCities('sao paulo, portugal')).toEqual([]);
	});

	it('falls back to substring matches when prefix matches are not enough', () => {
		const results = searchCities('nopolis');
		expect(results.some((c) => c.name === 'Innopolis')).toBe(true);
	});

	it('returns nothing for a blank query and respects the limit', () => {
		expect(searchCities('')).toEqual([]);
		expect(searchCities('   ')).toEqual([]);
		expect(searchCities(',')).toEqual([]);
		expect(searchCities('san', 3)).toHaveLength(3);
		expect(searchCities('san', 1)).toHaveLength(1);
	});
});

describe('populationAt', () => {
	it('looks up the population by exact city coordinates', () => {
		const innopolis = searchCities('Innopolis')[0];
		expect(populationAt(innopolis.lat, innopolis.lng)).toBe(5000);
	});

	it('returns undefined for coordinates outside the dataset', () => {
		expect(populationAt(0, 0)).toBeUndefined();
	});
});

describe('nearestCity', () => {
	it('finds the closest dataset city', () => {
		expect(nearestCity(55.7908, 49.1144).name).toBe('Kazan');
		expect(nearestCity(55.753686, 48.743306).name).toBe('Innopolis');
		expect(nearestCity(55.7558, 37.6173).name).toBe('Moscow');
	});
});
