import {
  DEFAULT_META_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  SITE_URL,
} from '~/lib/config';

const HEADING_FRAGMENT_REGEX = /\[#[\w-]*\]/g;

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') {
    end--;
  }
  return value.slice(0, end);
}

function stripFrontmatter(markdown: string): string {
  const normalized = markdown.replaceAll('\r\n', '\n');
  if (!normalized.startsWith('---\n')) {
    return normalized;
  }
  const closingIdx = normalized.indexOf('\n---', 4);
  if (closingIdx === -1) {
    return normalized;
  }
  const afterClosing = normalized.indexOf('\n', closingIdx + 4);
  return afterClosing === -1 ? '' : normalized.slice(afterClosing + 1);
}

function stripHtmlCommentsAndTags(input: string): string {
  let out = '';
  let i = 0;

  while (i < input.length) {
    if (input.startsWith('<!--', i)) {
      const endComment = input.indexOf('-->', i + 4);
      if (endComment === -1) {
        break;
      }
      out += ' ';
      i = endComment + 3;
      continue;
    }

    if (input[i] === '<') {
      const next = input[i + 1];
      if (next && /[a-zA-Z/!]/.test(next)) {
        const endTag = input.indexOf('>', i + 1);
        if (endTag !== -1) {
          out += ' ';
          i = endTag + 1;
          continue;
        }
      }
    }

    out += input[i];
    i++;
  }

  return out;
}

function stripMarkdownLinksAndDirectives(input: string): string {
  let out = '';
  let i = 0;

  while (i < input.length) {
    if (input[i] === '!' && input[i + 1] === '[') {
      const closeBracket = input.indexOf(']', i + 2);
      if (closeBracket !== -1 && input[closeBracket + 1] === '(') {
        const closeParen = input.indexOf(')', closeBracket + 2);
        if (closeParen !== -1) {
          i = closeParen + 1;
          continue;
        }
      }
    }

    if (input[i] === '[') {
      const closeBracket = input.indexOf(']', i + 1);
      if (closeBracket !== -1) {
        const label = input.slice(i + 1, closeBracket);
        const nextChar = input[closeBracket + 1];
        if (nextChar === '(') {
          const closeParen = input.indexOf(')', closeBracket + 2);
          if (closeParen !== -1) {
            out += label;
            i = closeParen + 1;
            continue;
          }
        } else if (nextChar === '[') {
          const closeRef = input.indexOf(']', closeBracket + 2);
          if (closeRef !== -1) {
            out += label;
            i = closeRef + 1;
            continue;
          }
        } else if (
          label.startsWith('tabs-start') ||
          label.startsWith('tabs-end') ||
          label.startsWith('tab ')
        ) {
          i = closeBracket + 1;
          continue;
        }
      }
    }

    out += input[i];
    i++;
  }

  return out;
}

function stripLinePrefix(line: string): string {
  let trimmed = line.trim();
  while (trimmed.startsWith('>')) {
    trimmed = trimmed.slice(1).trimStart();
  }
  if (
    trimmed.startsWith('- ') ||
    trimmed.startsWith('* ') ||
    trimmed.startsWith('+ ')
  ) {
    trimmed = trimmed.slice(2).trimStart();
  } else {
    let digitsEnd = 0;
    while (
      digitsEnd < trimmed.length &&
      trimmed[digitsEnd] >= '0' &&
      trimmed[digitsEnd] <= '9'
    ) {
      digitsEnd++;
    }
    if (
      digitsEnd > 0 &&
      trimmed[digitsEnd] === '.' &&
      trimmed[digitsEnd + 1] === ' '
    ) {
      trimmed = trimmed.slice(digitsEnd + 2).trimStart();
    }
  }
  return trimmed;
}

function isSkippableBlockLine(trimmedLine: string): boolean {
  if (!trimmedLine) {
    return true;
  }
  if (trimmedLine.startsWith('#') || trimmedLine.startsWith('|')) {
    return true;
  }
  if (trimmedLine.startsWith('![')) {
    return true;
  }
  const uniqueChars = new Set(trimmedLine);
  if (
    trimmedLine.length >= 3 &&
    uniqueChars.size === 1 &&
    (uniqueChars.has('-') || uniqueChars.has('*') || uniqueChars.has('_'))
  ) {
    return true;
  }
  return false;
}

function collapseWhitespace(input: string): string {
  return input.trim().split(/\s+/).join(' ');
}

function cleanParagraphText(lines: string[]): string {
  const joined = lines.map(stripLinePrefix).join(' ');
  const withoutHtml = stripHtmlCommentsAndTags(joined);
  const withoutLinks = stripMarkdownLinksAndDirectives(withoutHtml);
  const withoutFormatting = withoutLinks
    .replaceAll('`', '')
    .replaceAll('*', '')
    .replaceAll('_', '')
    .replaceAll('~', '');
  return collapseWhitespace(withoutFormatting);
}

/**
 * Resolves a page path or full URL into a canonical absolute URL without query or hash fragments.
 */
export function resolvePageUrl(
  pathOrUrl?: string,
  baseUrl: string = SITE_URL,
): string {
  const normalizedBase = trimTrailingSlashes(baseUrl);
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

  return `${normalizedBase}${trimTrailingSlashes(withLeadingSlash)}`;
}

/**
 * Resolves an image or asset path into an absolute URL suitable for Open Graph and Twitter Cards.
 */
export function resolveAssetUrl(
  assetPath?: string,
  baseUrl: string = SITE_URL,
): string {
  const normalizedBase = trimTrailingSlashes(baseUrl);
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

  const body = stripFrontmatter(markdown);
  const lines = body.split('\n');
  let inCodeBlock = false;
  let inHtmlComment = false;
  let paragraphLines: string[] = [];

  const flushParagraph = (): string | null => {
    if (paragraphLines.length === 0) {
      return null;
    }
    const text = cleanParagraphText(paragraphLines);
    paragraphLines = [];
    if (text.length < 20) {
      return null;
    }
    if (text.length <= maxLength) {
      return text;
    }
    const truncated = text.slice(0, maxLength - 3);
    const lastSpace = truncated.lastIndexOf(' ');
    const cutIndex = lastSpace > maxLength * 0.6 ? lastSpace : truncated.length;
    return `${truncated.slice(0, cutIndex).trim()}...`;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (inHtmlComment) {
      if (trimmed.includes('-->')) {
        inHtmlComment = false;
      }
      continue;
    }

    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      const candidate = flushParagraph();
      if (candidate) {
        return candidate;
      }
      inCodeBlock = !inCodeBlock;
      continue;
    }

    if (inCodeBlock) {
      continue;
    }

    if (trimmed.startsWith('<!--')) {
      const candidate = flushParagraph();
      if (candidate) {
        return candidate;
      }
      if (!trimmed.includes('-->')) {
        inHtmlComment = true;
      }
      continue;
    }

    if (!trimmed || isSkippableBlockLine(trimmed)) {
      const candidate = flushParagraph();
      if (candidate) {
        return candidate;
      }
      continue;
    }

    paragraphLines.push(rawLine);
  }

  const finalCandidate = flushParagraph();
  return finalCandidate || DEFAULT_META_DESCRIPTION;
}

/**
 * Removes heading anchor markers such as `[#section]` from a page title.
 * Markdown headlines use this syntax to set a custom anchor id, and it must not leak into document metadata.
 */
export function stripHeadingFragment(title?: string): string {
  if (!title) {
    return '';
  }

  return collapseWhitespace(title.replaceAll(HEADING_FRAGMENT_REGEX, ''));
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

  let rawHandle = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const hostname = parsed.hostname.toLowerCase();
      if (
        hostname === 'twitter.com' ||
        hostname === 'www.twitter.com' ||
        hostname === 'x.com' ||
        hostname === 'www.x.com'
      ) {
        const segment = parsed.pathname.split('/').filter(Boolean)[0] || '';
        rawHandle = segment;
      }
    } catch {
      rawHandle = trimmed;
    }
  }

  let cleanHandle = rawHandle.trim();
  while (cleanHandle.startsWith('@')) {
    cleanHandle = cleanHandle.slice(1);
  }
  cleanHandle = cleanHandle.trim();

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
