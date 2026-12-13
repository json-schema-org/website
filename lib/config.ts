export const HOST = 'https://www.json-schema.org';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://json-schema.org'
).replace(/\/+$/, '');

export const DEFAULT_SITE_NAME = 'JSON Schema';
export const DEFAULT_META_DESCRIPTION =
  'JSON Schema is a declarative language for annotating and validating JSON documents.';
export const DEFAULT_OG_IMAGE = '/img/what-is-json-schema.png';
export const DEFAULT_TWITTER_HANDLE = '@jsonschema';

export const DRAFT_ORDER = [
  '2020-12',
  '2019-09',
  '7',
  '6',
  '5',
  '4',
  '3',
  '2',
  '1',
  '0',
] as const;

export type JSONSchemaDraft = (typeof DRAFT_ORDER)[number];
