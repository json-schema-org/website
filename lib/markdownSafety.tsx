import React from 'react';

/**
 * Schemes that may appear on links rendered from markdown.
 * Relative references and fragments have no scheme.
 */
const ALLOWED_SCHEMES = new Set(['http:', 'https:', 'mailto:']);

/** Characters the HTML URL parser removes before it reads a scheme. */
function isIgnoredInUrl(code: number): boolean {
  return code <= 0x20 || code === 0x2028 || code === 0x2029;
}

function stripIgnoredInUrl(value: string): string {
  let out = '';
  for (const char of value) {
    if (isIgnoredInUrl(char.charCodeAt(0))) continue;
    out += char;
  }
  return out;
}

/**
 * Tags markdown-to-jsx may emit for repository content.
 * Custom components (Infobox, Warning, Star, …) are React types, not strings,
 * so they are not listed here. script, form, object, embed, and similar
 * active tags are intentionally absent.
 */
const ALLOWED_HTML_TAGS = new Set([
  'a',
  'abbr',
  'b',
  'blockquote',
  'br',
  'caption',
  'center',
  'cite',
  'code',
  'col',
  'colgroup',
  'dd',
  'del',
  'dfn',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'i',
  'iframe',
  'img',
  'kbd',
  'li',
  'mark',
  'ol',
  'p',
  'pre',
  'q',
  's',
  'samp',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'tt',
  'u',
  'ul',
  'var',
  'wbr',
  'details',
  'summary',
  'circle',
  'ellipse',
  'g',
  'line',
  'path',
  'polygon',
  'polyline',
  'rect',
  'svg',
]);

const URL_ATTRIBUTES = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'poster',
  'cite',
  'background',
  'xlink:href',
  'xlinkhref',
]);

function decodeHtmlNumericEntities(value: string): string | null {
  try {
    return value
      .replace(/&colon;/gi, ':')
      .replace(/&tab;/gi, '\t')
      .replace(/&newline;/gi, '\n')
      .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) =>
        String.fromCodePoint(parseInt(hex, 16)),
      )
      .replace(/&#(\d+);?/g, (_, dec: string) =>
        String.fromCodePoint(Number(dec)),
      );
  } catch {
    return null;
  }
}

/** Collapse a href the way browsers do before they read its scheme. */
function compactHref(value: string): string | null {
  const decoded = decodeHtmlNumericEntities(value);
  if (decoded === null) return null;

  const stripped = stripIgnoredInUrl(decoded);
  if (!stripped) return '';

  try {
    return stripIgnoredInUrl(decodeURIComponent(stripped));
  } catch {
    return null;
  }
}

/**
 * True when a markdown link target is http(s), mailto, a fragment, or a
 * relative reference. javascript:, data:, protocol-relative URLs, and any
 * other scheme are rejected.
 */
export function isAllowedMarkdownHref(href: unknown): href is string {
  if (typeof href !== 'string') return false;

  const compact = compactHref(href);
  if (!compact) return false;
  if (compact.startsWith('#') || compact.startsWith('?')) return true;
  if (
    compact.startsWith('//') ||
    compact.startsWith('\\') ||
    compact.startsWith('/\\')
  ) {
    return false;
  }
  if (compact.startsWith('/')) return true;

  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(compact);
  if (!scheme) return true;

  return ALLOWED_SCHEMES.has(`${scheme[1].toLowerCase()}:`);
}

function isAllowedMarkdownSrcSet(srcSet: unknown): srcSet is string {
  if (typeof srcSet !== 'string') return false;

  const candidates = srcSet
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (candidates.length === 0) return false;

  return candidates.every((entry) => {
    const url = entry.split(/\s+/)[0];
    return isAllowedMarkdownHref(url);
  });
}

export function sanitizeMarkdownHtmlProps(
  props: object | null | undefined,
): Record<string, unknown> {
  if (!props) return {};

  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props as Record<string, unknown>)) {
    const attr = key.toLowerCase();
    if (
      attr.startsWith('on') ||
      attr === 'srcdoc' ||
      attr === 'style' ||
      attr === 'allow'
    ) {
      continue;
    }
    if (attr === 'srcset') {
      if (isAllowedMarkdownSrcSet(value)) {
        next[key] = value;
      }
      continue;
    }
    if (URL_ATTRIBUTES.has(attr)) {
      if (typeof value === 'string' && isAllowedMarkdownHref(value)) {
        next[key] = value;
      }
      continue;
    }
    next[key] = value;
  }
  return next;
}

/**
 * markdown-to-jsx createElement hook. String tags must be on the allowlist.
 * Component overrides (Infobox, the anchor renderer, …) pass through.
 */
export function createSafeMarkdownElement(
  type: string | React.ComponentType<object>,
  props?: object | null,
  ...children: React.ReactNode[]
): React.ReactNode {
  if (typeof type !== 'string') {
    return React.createElement(type, props, ...children);
  }

  const tag = type.toLowerCase();
  if (!ALLOWED_HTML_TAGS.has(tag)) return null;

  const safeProps = sanitizeMarkdownHtmlProps(props);
  if (tag === 'iframe') {
    if (typeof safeProps.src !== 'string') return null;
    safeProps.sandbox = '';
  }

  return React.createElement(
    tag as keyof React.JSX.IntrinsicElements,
    safeProps,
    ...children,
  );
}
