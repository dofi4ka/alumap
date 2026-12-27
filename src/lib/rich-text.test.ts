import { describe, expect, it } from 'vitest';
import {
	decodeEntities,
	looksLikeHtml,
	normalizeRichText,
	plainTextToHtml,
	stripTags
} from './rich-text.ts';

describe('looksLikeHtml', () => {
	it('detects tags produced by the editor', () => {
		expect(looksLikeHtml('<p>Hello</p>')).toBe(true);
		expect(looksLikeHtml('text <strong>bold</strong>')).toBe(true);
		expect(looksLikeHtml('<H2>Title</H2>')).toBe(true);
		expect(looksLikeHtml('<a href="https://example.com">link</a>')).toBe(true);
		expect(looksLikeHtml('<br>')).toBe(true);
	});

	it('does not treat plain text with comparison signs as HTML', () => {
		expect(looksLikeHtml('1 < 2 and 3 > 2')).toBe(false);
		expect(looksLikeHtml('plain text')).toBe(false);
		expect(looksLikeHtml('')).toBe(false);
	});
});

describe('plainTextToHtml', () => {
	it('escapes HTML special characters', () => {
		expect(plainTextToHtml(`<b> "x" & 'y' </b>`)).toBe(
			'<p>&lt;b&gt; &quot;x&quot; &amp; &#39;y&#39; &lt;/b&gt;</p>'
		);
	});

	it('turns single newlines into line breaks and blank lines into paragraphs', () => {
		expect(plainTextToHtml('first line\nsecond line\n\nnext paragraph')).toBe(
			'<p>first line<br />second line</p><p>next paragraph</p>'
		);
	});

	it('skips empty paragraphs and empty input', () => {
		expect(plainTextToHtml('a\n\n\n\nb')).toBe('<p>a</p><p>b</p>');
		expect(plainTextToHtml('')).toBe('');
	});
});

describe('normalizeRichText', () => {
	it('returns an empty string for missing or whitespace-only values', () => {
		expect(normalizeRichText(null)).toBe('');
		expect(normalizeRichText(undefined)).toBe('');
		expect(normalizeRichText('   \n ')).toBe('');
	});

	it('upgrades plain text to paragraphs and keeps HTML as is', () => {
		expect(normalizeRichText('  hello\n\nworld  ')).toBe('<p>hello</p><p>world</p>');
		expect(normalizeRichText('  <p>hello</p>  ')).toBe('<p>hello</p>');
	});
});

describe('decodeEntities', () => {
	it('decodes the supported named and numeric entities', () => {
		expect(decodeEntities('&amp;&lt;&gt;&quot;&#39;&nbsp;')).toBe(`&<>"' `);
	});

	it('leaves unknown entities untouched', () => {
		expect(decodeEntities('&copy; &#169; &amp;')).toBe('&copy; &#169; &');
	});
});

describe('stripTags', () => {
	it('converts paragraphs, list items, headings and line breaks to newlines', () => {
		expect(stripTags('<p>Hello <strong>world</strong></p><p>Second<br>line</p>')).toBe(
			'Hello world\nSecond\nline'
		);
		expect(stripTags('<h2>Title</h2><ul><li>One</li><li>Two</li></ul>')).toBe('Title\nOne\nTwo');
		expect(stripTags('<blockquote>Quote</blockquote><p>After</p>')).toBe('Quote\nAfter');
	});

	it('decodes entities and removes remaining tags', () => {
		expect(stripTags('<p><a href="/x">A &amp; B</a></p>')).toBe('A & B');
	});

	it('collapses long runs of blank lines and trims whitespace', () => {
		expect(stripTags('<p>one</p><p><br /></p><p><br /></p><p>two</p>')).toBe('one\n\ntwo');
		expect(stripTags('<p>  padded  </p>')).toBe('padded');
		expect(stripTags('')).toBe('');
	});
});
