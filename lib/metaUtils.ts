import {
  DEFAULT_META_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_URL,
} from '~/lib/config';

/**
 * Resolves a page path or full URL into a canonical absolute URL without query or hash fragments.
 */
export function resolvePageUrl(
  pathOrUrl?: string,
  baseUrl: string = SITE_URL,
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  if (!pathOrUrl) {
    return `${normalizedBase}/`;
  }

  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl.split(/[?#]/)[0];
  }

  const cleanPath = pathOrUrl.split(/[?#]/)[0] || '/';
  const withLeadingSlash = cleanPath.startsWith('/')
    ? cleanPath
    : `/${cleanPath}`;

  if (withLeadingSlash === '/') {
    return `${normalizedBase}/`;
  }

  return `${normalizedBase}${withLeadingSlash.replace(/\/+$/, '')}`;
}

/**
 * Resolves an image or asset path into an absolute URL suitable for Open Graph and Twitter Cards.
 */
export function resolveAssetUrl(
  assetPath?: string,
  baseUrl: string = SITE_URL,
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const target = assetPath?.trim() || DEFAULT_OG_IMAGE;

  if (/^https?:\/\//i.test(target)) {
    return target;
  }

  const withLeadingSlash = target.startsWith('/') ? target : `/${target}`;
  return `${normalizedBase}${withLeadingSlash}`;
}

/**
 * Extracts a concise plain-text meta description from markdown content.
 */
export function extractMetaDescription(
  markdown?: string,
  maxLength = 160,
): string {
  if (!markdown || !markdown.trim()) {
    return DEFAULT_META_DESCRIPTION;
  }

  // Strip frontmatter, fenced code blocks, HTML comments, custom tab directives, and HTML tags
  const cleaned = markdown
    .replace(/^---[\s\S]*?---\s*/m, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\[(?:tabs-start|tabs-end|tab\b)[^\]]*\]/g, '')
    .replace(/<[^>]+>/g, ' ');

  const paragraphs = cleaned
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  for (const block of paragraphs) {
    // Skip headings, horizontal rules, standalone images, and table rows
    if (/^(?:#{1,6}\s|[-*_]{3,}$|!\[|\|)/.test(block)) {
      continue;
    }

    const plainText = block
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
      .replace(/^>\s?/gm, '')
      .replace(/^[-*+]\s+/gm, '')
      .replace(/^\d+\.\s+/gm, '')
      .replace(/[`*_~]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (plainText.length < 20) {
      continue;
    }

    if (plainText.length <= maxLength) {
      return plainText;
    }

    const truncated = plainText.slice(0, maxLength - 3);
    const lastSpace = truncated.lastIndexOf(' ');
    const cutIndex = lastSpace > maxLength * 0.6 ? lastSpace : truncated.length;
    return `${truncated.slice(0, cutIndex).trim()}...`;
  }

  return DEFAULT_META_DESCRIPTION;
}

/**
 * Normalizes a Twitter/X handle or profile URL to `@username` format.
 */
export function normalizeTwitterHandle(handle?: string): string | undefined {
  if (!handle) {
    return undefined;
  }

  const trimmed = handle.trim();
  if (!trimmed) {
    return undefined;
  }

  const urlMatch = trimmed.match(
    /^https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/(@?[^/?#]+)/i,
  );
  const rawHandle = urlMatch ? urlMatch[1] : trimmed;
  const cleanHandle = rawHandle.replace(/^@+/, '').trim();

  return cleanHandle ? `@${cleanHandle}` : undefined;
}

/**
 * Converts a date value to an ISO-8601 string if valid.
 */
export function toIsoDateString(dateValue?: string | Date): string | undefined {
  if (!dateValue) {
    return undefined;
  }

  const parsed = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }

  return parsed.toISOString();
}
