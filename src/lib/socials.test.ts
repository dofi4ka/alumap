import { describe, expect, it } from 'vitest';
import {
	faviconUrl,
	genericPlatform,
	normalizeUrl,
	platformFor,
	socialLabel,
	socialPlatforms
} from './socials.ts';

describe('socialPlatforms', () => {
	it('has unique ids and a generic web fallback last', () => {
		const ids = socialPlatforms.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(socialPlatforms.at(-1)).toBe(genericPlatform);
		expect(genericPlatform.id).toBe('web');
	});
});

describe('normalizeUrl', () => {
	it('adds https to a naked domain', () => {
		expect(normalizeUrl('github.com/me')).toBe('https://github.com/me');
		expect(normalizeUrl('example.com')).toBe('https://example.com');
	});

	it('keeps http(s) links unchanged', () => {
		expect(normalizeUrl('http://example.com')).toBe('http://example.com');
		expect(normalizeUrl('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
		expect(normalizeUrl('HTTPS://example.com')).toBe('HTTPS://example.com');
	});

	it('returns null for null', () => {
		expect(normalizeUrl(null)).toBeNull();
	});
});

describe('platformFor', () => {
	it('recognises platforms by host, with or without www or a subdomain', () => {
		expect(platformFor('https://github.com/me').id).toBe('github');
		expect(platformFor('github.com/me').id).toBe('github');
		expect(platformFor('https://www.github.com/me').id).toBe('github');
		expect(platformFor('https://gist.github.com/me').id).toBe('github');
		expect(platformFor('https://twitter.com/me').id).toBe('x');
		expect(platformFor('https://x.com/me').id).toBe('x');
		expect(platformFor('https://lnkd.in/abc').id).toBe('linkedin');
		expect(platformFor('https://t.me/me').id).toBe('telegram');
		expect(platformFor('https://youtu.be/abc').id).toBe('youtube');
		expect(platformFor('https://dev.to/me').id).toBe('devto');
	});

	it('does not match a host that only ends with a similar suffix', () => {
		expect(platformFor('https://notgithub.com/me').id).toBe('web');
	});

	it('falls back to the generic platform for unknown or invalid links', () => {
		expect(platformFor('https://example.com/me')).toBe(genericPlatform);
		expect(platformFor('not a url')).toBe(genericPlatform);
	});
});

describe('faviconUrl', () => {
	it('sends only the normalized host to the favicon service', () => {
		expect(faviconUrl('https://www.github.com/me/private?token=1')).toBe(
			'https://www.google.com/s2/favicons?domain=github.com&sz=64'
		);
		expect(faviconUrl('example.com/path', 32)).toBe(
			'https://www.google.com/s2/favicons?domain=example.com&sz=32'
		);
	});

	it('returns null for invalid links', () => {
		expect(faviconUrl('not a url')).toBeNull();
	});
});

describe('socialLabel', () => {
	it('uses the platform label for known platforms', () => {
		expect(socialLabel('https://github.com/me')).toBe('GitHub');
		expect(socialLabel('https://t.me/me')).toBe('Telegram');
	});

	it('uses the hostname for generic links', () => {
		expect(socialLabel('https://www.example.com/a')).toBe('example.com');
		expect(socialLabel('example.org')).toBe('example.org');
	});

	it('falls back to Link for invalid links', () => {
		expect(socialLabel('not a url')).toBe('Link');
	});
});
