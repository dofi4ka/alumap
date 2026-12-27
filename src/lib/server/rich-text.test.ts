import { describe, expect, it } from 'vitest';
import { richTextFromForm, richTextPreview, sanitizeRichText } from './rich-text.ts';

const form = (value: string) => {
	const fd = new FormData();
	fd.append('content', value);
	return fd;
};

describe('sanitizeRichText', () => {
	it('returns an empty string for empty input', () => {
		expect(sanitizeRichText(null)).toBe('');
		expect(sanitizeRichText(undefined)).toBe('');
		expect(sanitizeRichText('   ')).toBe('');
	});

	it('upgrades legacy plain text to paragraphs', () => {
		expect(sanitizeRichText('hello\n\nworld')).toBe('<p>hello</p><p>world</p>');
	});

	it('keeps allowed editor tags and attributes', () => {
		const html =
			'<h2>Title</h2><p>Hello <strong>bold</strong> <em>italic</em> <u>under</u> <s>gone</s></p>' +
			'<ul><li>one</li><li>two</li></ul><blockquote>quote</blockquote>' +
			'<pre><code>const x = 1;</code></pre><hr />';
		const result = sanitizeRichText(html);
		for (const tag of [
			'<h2>',
			'<strong>',
			'<em>',
			'<u>',
			'<s>',
			'<ul>',
			'<li>',
			'<blockquote>',
			'<pre>',
			'<code>',
			'<hr'
		]) {
			expect(result).toContain(tag);
		}
	});

	it('strips disallowed tags and their content where appropriate', () => {
		const result = sanitizeRichText(
			'<p>Safe</p><script>alert("xss")</script><style>body{}</style><iframe src="x"></iframe>'
		);
		expect(result).toContain('<p>Safe</p>');
		expect(result).not.toContain('script');
		expect(result).not.toContain('alert');
		expect(result).not.toContain('style');
		expect(result).not.toContain('iframe');
	});

	it('removes event handlers and javascript links', () => {
		const result = sanitizeRichText(
			'<p onclick="alert(1)">Click <a href="javascript:alert(1)">here</a></p>'
		);
		expect(result).not.toContain('onclick');
		expect(result).not.toContain('javascript:');
		expect(result).toContain('Click');
		expect(result).toContain('here');
	});

	it('adds target and rel attributes to links', () => {
		const result = sanitizeRichText(
			'<p><a href="https://example.com" title="Example">link</a></p>'
		);
		expect(result).toContain('href="https://example.com"');
		expect(result).toContain('target="_blank"');
		expect(result).toContain('rel="noopener nofollow"');
		expect(result).toContain('title="Example"');
	});

	it('allows http, https and mailto links only', () => {
		expect(sanitizeRichText('<a href="mailto:me@example.com">mail</a>')).toContain(
			'href="mailto:me@example.com"'
		);
		expect(sanitizeRichText('<a href="ftp://example.com/file">file</a>')).not.toContain('href=');
	});

	it('replaces non-breaking spaces with regular spaces', () => {
		expect(sanitizeRichText('<p>a&nbsp;b</p>')).toBe('<p>a b</p>');
	});
});

describe('richTextPreview', () => {
	it('returns plain text without markup or entities', () => {
		expect(richTextPreview('<p>Hello <strong>world</strong> &amp; friends</p>')).toBe(
			'Hello world & friends'
		);
		expect(richTextPreview('line one\n\nline two')).toBe('line one\nline two');
	});

	it('returns an empty string for empty input', () => {
		expect(richTextPreview(null)).toBe('');
		expect(richTextPreview('')).toBe('');
	});
});

describe('richTextFromForm', () => {
	it('sanitizes the submitted field', () => {
		const result = richTextFromForm(form('<p>Hi<script>bad()</script></p>'), 'content', 100);
		expect(result).toEqual({ html: '<p>Hi</p>' });
	});

	it('returns an empty value for missing or blank fields', () => {
		expect(richTextFromForm(new FormData(), 'content', 100)).toEqual({ html: '' });
		expect(richTextFromForm(form('<p><br /></p>'), 'content', 100)).toEqual({ html: '' });
	});

	it('rejects text over the character limit using the plain-text length', () => {
		const result = richTextFromForm(form('<p><strong>12345</strong></p>'), 'content', 4);
		expect(result).toEqual({ error: 'Text is too long (maximum 4 characters)' });
	});

	it('rejects HTML over the absolute size limit', () => {
		const huge = `<p>${'a'.repeat(200_000)}</p>`;
		const result = richTextFromForm(form(huge), 'content', 300_000);
		expect(result).toEqual({ error: 'Text is too long' });
	});
});
