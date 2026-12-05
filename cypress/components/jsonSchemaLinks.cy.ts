import jsonSchemaReferences from '~/components/jsonSchemaLinks';
import { listMarkdownHeadingIds } from '~/lib/dedupeHeadingIds';

const keywordRoutes: Record<string, string> = {
  prefixItems: '/understanding-json-schema/reference/array#tupleValidation',
  additionalItems: '/understanding-json-schema/reference/array#additionalitems',
  unevaluatedItems:
    '/understanding-json-schema/reference/array#unevaluateditems',
  contains: '/understanding-json-schema/reference/array#contains',
  minContains:
    '/understanding-json-schema/reference/array#mincontains-maxcontains',
  maxContains:
    '/understanding-json-schema/reference/array#mincontains-maxcontains',
  minItems: '/understanding-json-schema/reference/array#length',
  maxItems: '/understanding-json-schema/reference/array#length',
  uniqueItems: '/understanding-json-schema/reference/array#uniqueItems',
  allOf: '/understanding-json-schema/reference/combining#allOf',
  anyOf: '/understanding-json-schema/reference/combining#anyOf',
  oneOf: '/understanding-json-schema/reference/combining#oneOf',
  not: '/understanding-json-schema/reference/combining#not',
  if: '/understanding-json-schema/reference/conditionals#ifthenelse',
  then: '/understanding-json-schema/reference/conditionals#ifthenelse',
  else: '/understanding-json-schema/reference/conditionals#ifthenelse',
  dependencies:
    '/understanding-json-schema/reference/conditionals#dependentSchemas',
  propertyNames: '/understanding-json-schema/reference/object#propertyNames',
  unevaluatedProperties:
    '/understanding-json-schema/reference/object#unevaluatedproperties',
  minProperties: '/understanding-json-schema/reference/object#size',
  maxProperties: '/understanding-json-schema/reference/object#size',
  $defs: '/understanding-json-schema/structuring#defs',
  definitions: '/understanding-json-schema/structuring#defs',
  const: '/understanding-json-schema/reference/const',
  $comment: '/understanding-json-schema/reference/comments',
  format: '/understanding-json-schema/reference/type#format',
  $anchor: '/understanding-json-schema/structuring#anchor',
  enum: '/understanding-json-schema/reference/enum',
  title: '/understanding-json-schema/reference/annotations',
  description: '/understanding-json-schema/reference/annotations',
  default: '/understanding-json-schema/reference/annotations',
  examples: '/understanding-json-schema/reference/annotations',
  readOnly: '/understanding-json-schema/reference/annotations',
  writeOnly: '/understanding-json-schema/reference/annotations',
  deprecated: '/understanding-json-schema/reference/annotations',
  contentMediaType:
    '/understanding-json-schema/reference/non_json_data#contentmediatype-and-contentencoding',
  contentEncoding:
    '/understanding-json-schema/reference/non_json_data#contentmediatype-and-contentencoding',
  contentSchema:
    '/understanding-json-schema/reference/non_json_data#contentschema',
};

describe('jsonSchemaLinks', () => {
  it('should point the added keywords at the reference sections', () => {
    Object.entries(keywordRoutes).forEach(([keyword, route]) => {
      expect(jsonSchemaReferences.objectProperty[keyword], keyword).to.equal(
        route,
      );
    });
  });

  it('should point every keyword link at a page and heading that exist', () => {
    const links = [
      ...Object.entries(jsonSchemaReferences.objectProperty),
      ...Object.entries(jsonSchemaReferences.stringValue),
    ];
    const byFile = new Map<
      string,
      { keyword: string; hash: string | null }[]
    >();

    links.forEach(([keyword, route]) => {
      const hashIndex = route.indexOf('#');
      const pathname = hashIndex === -1 ? route : route.slice(0, hashIndex);
      const hash = hashIndex === -1 ? null : route.slice(hashIndex + 1);
      const file = `pages${pathname}.md`;
      const group = byFile.get(file) || [];
      group.push({ keyword, hash });
      byFile.set(file, group);
    });

    byFile.forEach((entries, file) => {
      cy.readFile(file).then((markdown: string) => {
        const ids = new Set(listMarkdownHeadingIds(markdown));
        entries.forEach(({ keyword, hash }) => {
          if (!hash) return;
          expect(ids.has(hash), `${keyword} -> ${file}#${hash}`).to.equal(true);
        });
      });
    });
  });
});
