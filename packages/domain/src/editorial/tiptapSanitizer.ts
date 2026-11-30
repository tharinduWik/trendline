/**
 * Safe Tiptap JSON Document Sanitizer & HTML Renderer
 *
 * Enforces strict node and mark allowlists, validates link protocols (HTTP/HTTPS only),
 * escapes text, extracts word count, and calculates estimated reading time.
 */

export interface TiptapNode {
  type: string;
  attrs?: Record<string, any>;
  content?: TiptapNode[];
  marks?: Array<{
    type: string;
    attrs?: Record<string, any>;
  }>;
  text?: string;
}

export interface SanitizedContentResult {
  html: string;
  plainText: string;
  wordCount: number;
  readTimeMinutes: number;
  isValid: boolean;
  errors: string[];
}

/** Converts constrained generated semantic HTML into the document shape Tiptap consumes. */
export function htmlToTiptapDocument(html: string): Record<string, unknown> {
  const cleanHtml = html.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '').trim();
  const blocks = cleanHtml.match(/<(p|h[2-4]|blockquote)[^>]*>[\s\S]*?<\/\1>/gi) || [];
  const decodeEntities = (value: string) =>
    value
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&#(\d+);/g, (_match, decimal: string) => String.fromCodePoint(Number(decimal)))
      .replace(/&#x([\da-f]+);/gi, (_match, hexadecimal: string) =>
        String.fromCodePoint(Number.parseInt(hexadecimal, 16)),
      );
  const toText = (value: string) =>
    decodeEntities(
      value
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    );
  const nodes: TiptapNode[] = [];

  for (const block of blocks) {
    const tagMatch = /^<(p|h[2-4]|blockquote)\b[^>]*>([\s\S]*)<\/\1>$/i.exec(block.trim());
    if (!tagMatch) continue;
    const tagName = tagMatch[1];
    const blockHtml = tagMatch[2];
    if (!tagName || blockHtml === undefined) continue;
    const tag = tagName.toLowerCase();
    const text = toText(blockHtml);
    if (!text) continue;
    const content: TiptapNode[] = [{ type: 'text', text }];
    if (tag === 'blockquote') {
      nodes.push({ type: 'blockquote', content: [{ type: 'paragraph', content }] });
    } else if (tag.startsWith('h')) {
      nodes.push({ type: 'heading', attrs: { level: Number(tag.slice(1)) }, content });
    } else {
      nodes.push({ type: 'paragraph', content });
    }
  }

  if (nodes.length === 0) {
    const text = toText(cleanHtml);
    if (text) nodes.push({ type: 'paragraph', content: [{ type: 'text', text }] });
  }
  return { type: 'doc', content: nodes };
}

const ALLOWED_NODES = new Set([
  'doc',
  'paragraph',
  'heading',
  'bulletList',
  'orderedList',
  'listItem',
  'blockquote',
  'horizontalRule',
  'text',
  'image',
  'figure',
]);

const ALLOWED_MARKS = new Set(['bold', 'italic', 'underline', 'strike', 'link']);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(url: string | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  // Strictly enforce http or https protocols
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function sanitizeAndRenderTiptap(doc: any): SanitizedContentResult {
  const errors: string[] = [];
  const textChunks: string[] = [];

  if (!doc || typeof doc !== 'object') {
    return {
      html: '',
      plainText: '',
      wordCount: 0,
      readTimeMinutes: 1,
      isValid: false,
      errors: ['Document must be a valid object'],
    };
  }

  function renderNode(node: TiptapNode): string {
    if (!node || typeof node !== 'object') return '';

    if (!ALLOWED_NODES.has(node.type)) {
      errors.push(`Disallowed node type: ${node.type}`);
      return '';
    }

    if (node.type === 'text') {
      const rawText = node.text || '';
      textChunks.push(rawText);
      let escaped = escapeHtml(rawText);

      if (Array.isArray(node.marks)) {
        for (const mark of node.marks) {
          if (!ALLOWED_MARKS.has(mark.type)) {
            errors.push(`Disallowed mark type: ${mark.type}`);
            continue;
          }

          switch (mark.type) {
            case 'bold':
              escaped = `<strong>${escaped}</strong>`;
              break;
            case 'italic':
              escaped = `<em>${escaped}</em>`;
              break;
            case 'underline':
              escaped = `<u>${escaped}</u>`;
              break;
            case 'strike':
              escaped = `<s>${escaped}</s>`;
              break;
            case 'link': {
              const safeHref = sanitizeUrl(mark.attrs?.href);
              if (safeHref) {
                escaped = `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${escaped}</a>`;
              } else {
                errors.push(`Unsafe link protocol rejected: ${mark.attrs?.href}`);
              }
              break;
            }
          }
        }
      }
      return escaped;
    }

    const childrenHtml = Array.isArray(node.content) ? node.content.map(renderNode).join('') : '';

    switch (node.type) {
      case 'doc':
        return childrenHtml;
      case 'paragraph':
        return `<p>${childrenHtml || '<br>'}</p>`;
      case 'heading': {
        const rawLevel = Number(node.attrs?.level) || 2;
        const level = Math.min(Math.max(rawLevel, 2), 4); // Only H2, H3, H4
        return `<h${level}>${childrenHtml}</h${level}>`;
      }
      case 'bulletList':
        return `<ul>${childrenHtml}</ul>`;
      case 'orderedList':
        return `<ol>${childrenHtml}</ol>`;
      case 'listItem':
        return `<li>${childrenHtml}</li>`;
      case 'blockquote':
        return `<blockquote>${childrenHtml}</blockquote>`;
      case 'horizontalRule':
        return `<hr />`;
      case 'image':
      case 'figure': {
        const src = sanitizeUrl(node.attrs?.src);
        const alt = escapeHtml(node.attrs?.alt || '');
        const caption = escapeHtml(node.attrs?.caption || '');
        const mediaId = node.attrs?.mediaId ? escapeHtml(String(node.attrs.mediaId)) : '';
        if (src) {
          if (caption) {
            return `<figure class="article-inline-image" data-media-id="${mediaId}"><img src="${escapeHtml(src)}" alt="${alt}" loading="lazy" /><figcaption>${caption}</figcaption></figure>`;
          }
          return `<img class="article-inline-image" data-media-id="${mediaId}" src="${escapeHtml(src)}" alt="${alt}" loading="lazy" />`;
        }
        return '';
      }
      default:
        return childrenHtml;
    }
  }

  const html = renderNode(doc);
  const plainText = textChunks.join(' ').replace(/\s+/g, ' ').trim();
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return {
    html,
    plainText,
    wordCount,
    readTimeMinutes,
    isValid: errors.length === 0,
    errors,
  };
}
