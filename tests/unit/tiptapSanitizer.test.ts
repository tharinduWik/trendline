import { describe, it, expect } from 'vitest';
import { htmlToTiptapDocument, sanitizeAndRenderTiptap } from '@trendline/domain';

describe('Tiptap JSON Sanitizer & HTML Renderer', () => {
  it('renders valid basic document with paragraphs and headings', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Historic Collaboration' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Zendaya and Tom Holland announced their new feature film today.',
            },
          ],
        },
      ],
    };

    const result = sanitizeAndRenderTiptap(doc);

    expect(result.isValid).toBe(true);
    expect(result.html).toBe(
      '<h2>Historic Collaboration</h2><p>Zendaya and Tom Holland announced their new feature film today.</p>',
    );
    expect(result.plainText).toBe(
      'Historic Collaboration Zendaya and Tom Holland announced their new feature film today.',
    );
    expect(result.wordCount).toBe(12);
    expect(result.readTimeMinutes).toBe(1);
    expect(result.errors).toHaveLength(0);
  });

  it('correctly applies inline formatting marks: bold, italic, underline, strike', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Bold ', marks: [{ type: 'bold' }] },
            { type: 'text', text: 'Italic ', marks: [{ type: 'italic' }] },
            { type: 'text', text: 'Underline ', marks: [{ type: 'underline' }] },
            { type: 'text', text: 'Strike', marks: [{ type: 'strike' }] },
          ],
        },
      ],
    };

    const result = sanitizeAndRenderTiptap(doc);

    expect(result.isValid).toBe(true);
    expect(result.html).toBe(
      '<p><strong>Bold </strong><em>Italic </em><u>Underline </u><s>Strike</s></p>',
    );
  });

  it('escapes dangerous HTML characters in text to prevent XSS', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: '<script>alert("xss")</script> & "quotes" \'test\'',
            },
          ],
        },
      ],
    };

    const result = sanitizeAndRenderTiptap(doc);

    expect(result.isValid).toBe(true);
    expect(result.html).not.toContain('<script>');
    expect(result.html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(result.html).toContain('&amp; &quot;quotes&quot; &#39;test&#39;');
  });

  it('allows safe HTTPS links and sets rel="noopener noreferrer"', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Variety Report',
              marks: [{ type: 'link', attrs: { href: 'https://variety.com/article' } }],
            },
          ],
        },
      ],
    };

    const result = sanitizeAndRenderTiptap(doc);

    expect(result.isValid).toBe(true);
    expect(result.html).toBe(
      '<p><a href="https://variety.com/article" target="_blank" rel="noopener noreferrer">Variety Report</a></p>',
    );
  });

  it('strictly rejects dangerous link protocols like javascript: or data:', () => {
    const dangerousDoc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Click Here',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
          ],
        },
      ],
    };

    const result = sanitizeAndRenderTiptap(dangerousDoc);

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Unsafe link protocol rejected: javascript:alert(1)');
    expect(result.html).not.toContain('href');
    expect(result.html).toBe('<p>Click Here</p>');
  });

  it('renders lists, blockquotes, and horizontal dividers', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Bullet Item 1' }],
                },
              ],
            },
          ],
        },
        {
          type: 'blockquote',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Notable quote from producer' }],
            },
          ],
        },
        { type: 'horizontalRule' },
      ],
    };

    const result = sanitizeAndRenderTiptap(doc);

    expect(result.isValid).toBe(true);
    expect(result.html).toBe(
      '<ul><li><p>Bullet Item 1</p></li></ul><blockquote><p>Notable quote from producer</p></blockquote><hr />',
    );
  });

  it('rejects unsupported node types such as raw script or iframe tags', () => {
    const maliciousDoc = {
      type: 'doc',
      content: [
        {
          type: 'iframe',
          attrs: { src: 'https://evil.com/payload' },
        },
        {
          type: 'script',
          content: [{ type: 'text', text: 'stealCookies()' }],
        },
      ],
    };

    const result = sanitizeAndRenderTiptap(maliciousDoc);

    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.html).toBe('');
  });

  it('converts generated semantic HTML into editable structured Tiptap prose', () => {
    const document = htmlToTiptapDocument(
      '<p>The studio confirmed the release date.</p><h2>What it means</h2><blockquote>Production begins next year.</blockquote><script>alert(1)</script>',
    );
    const result = sanitizeAndRenderTiptap(document);

    expect(result.isValid).toBe(true);
    expect(result.html).toBe(
      '<p>The studio confirmed the release date.</p><h2>What it means</h2><blockquote><p>Production begins next year.</p></blockquote>',
    );
    expect(result.plainText).not.toContain('alert');
  });
});
