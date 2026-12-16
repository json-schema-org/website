import getScopesOfParsedJsonSchema from '~/lib/getScopesOfParsedJsonSchema';

// builds the json path the parser uses, e.g. at('properties', 'name') -> $['properties']['name']
const at = (...segments: (string | number)[]) =>
  `$${segments
    .map((segment) =>
      typeof segment === 'number' ? `[${segment}]` : `['${segment}']`,
    )
    .join('')}`;

const paths = (schema: unknown) =>
  getScopesOfParsedJsonSchema(schema).map((entry) => entry.jsonPath);

describe('getScopesOfParsedJsonSchema nested keywords', () => {
  it('keeps the historical order for object properties and patternProperties', () => {
    expect(
      paths({
        type: 'object',
        properties: {
          name: { type: 'string' },
          address: {
            type: 'object',
            properties: { street: { type: 'string' } },
          },
        },
        patternProperties: {
          '^S_': { type: 'string' },
          '^I_': { type: 'integer' },
        },
      }),
    ).to.deep.equal([
      at(),
      at('properties', 'name'),
      at('properties', 'address'),
      at('properties', 'address', 'properties', 'street'),
      at('patternProperties', '^S_'),
      at('patternProperties', '^I_'),
    ]);
  });

  it('keeps a single schema-valued items keyword as one nested scope', () => {
    expect(
      paths({
        type: 'array',
        items: { type: 'string' },
      }),
    ).to.deep.equal([at(), at('items')]);
  });

  it('scopes a property nested in anyOf and does not inline $ref into definitions', () => {
    // https://github.com/json-schema-org/website/issues/2174
    // The definition itself is covered by #2012. This issue is the branch that is written inline.
    const schema = {
      type: 'object',
      properties: {
        meta: {
          type: 'object',
          anyOf: [
            {
              type: 'object',
              properties: {
                published: { type: 'boolean' },
              },
            },
            { $ref: '#/definitions/authorInfo' },
          ],
        },
      },
      definitions: {
        authorInfo: {
          type: 'object',
          properties: {
            name: { type: 'string' },
          },
        },
      },
    };

    const result = paths(schema);

    expect(result).to.deep.equal([
      at(),
      at('properties', 'meta'),
      at('properties', 'meta', 'anyOf', 0),
      at('properties', 'meta', 'anyOf', 0, 'properties', 'published'),
      at('properties', 'meta', 'anyOf', 1),
      at('definitions', 'authorInfo'),
      at('definitions', 'authorInfo', 'properties', 'name'),
    ]);
  });

  it('scopes combinators and not when the schema omits type', () => {
    expect(
      paths({
        allOf: [{ properties: { a: { type: 'string' } } }],
        anyOf: [{ properties: { b: { type: 'number' } } }],
        oneOf: [{ properties: { c: { type: 'boolean' } } }],
        not: { properties: { d: { type: 'null' } } },
      }),
    ).to.deep.equal([
      at(),
      at('allOf', 0),
      at('allOf', 0, 'properties', 'a'),
      at('anyOf', 0),
      at('anyOf', 0, 'properties', 'b'),
      at('oneOf', 0),
      at('oneOf', 0, 'properties', 'c'),
      at('not'),
      at('not', 'properties', 'd'),
    ]);
  });

  it('scopes if, then, and else, including a deeply nested combinator', () => {
    expect(
      paths({
        if: { properties: { country: { const: 'US' } } },
        then: {
          properties: {
            postal_code: { pattern: '\\d{5}' },
          },
        },
        else: {
          anyOf: [
            { type: 'object', properties: { postal_code: { type: 'string' } } },
          ],
        },
      }),
    ).to.deep.equal([
      at(),
      at('if'),
      at('if', 'properties', 'country'),
      at('then'),
      at('then', 'properties', 'postal_code'),
      at('else'),
      at('else', 'anyOf', 0),
      at('else', 'anyOf', 0, 'properties', 'postal_code'),
    ]);
  });

  it('scopes additionalProperties and other single nested schemas, including booleans', () => {
    expect(
      paths({
        type: 'object',
        additionalProperties: { type: 'string' },
        unevaluatedProperties: false,
        propertyNames: { type: 'string' },
        dependentSchemas: {
          credit_card: { properties: { billing_address: { type: 'string' } } },
        },
      }),
    ).to.deep.equal([
      at(),
      at('additionalProperties'),
      at('unevaluatedProperties'),
      at('propertyNames'),
      at('dependentSchemas', 'credit_card'),
      at('dependentSchemas', 'credit_card', 'properties', 'billing_address'),
    ]);
  });

  it('scopes schema-valued dependencies and skips property-name arrays', () => {
    expect(
      paths({
        dependencies: {
          bar: ['foo'],
          credit_card: {
            properties: { billing_address: { type: 'string' } },
          },
          toggle: false,
        },
      }),
    ).to.deep.equal([
      at(),
      at('dependencies', 'credit_card'),
      at('dependencies', 'credit_card', 'properties', 'billing_address'),
      at('dependencies', 'toggle'),
    ]);
  });

  it('scopes array subschemas other than items', () => {
    expect(
      paths({
        type: 'array',
        items: { type: 'string' },
        contains: { type: 'number' },
        additionalItems: false,
        unevaluatedItems: { type: 'boolean' },
      }),
    ).to.deep.equal([
      at(),
      at('items'),
      at('additionalItems'),
      at('unevaluatedItems'),
      at('contains'),
    ]);
  });

  it('does not treat annotation and instance keywords as nested schemas', () => {
    expect(
      paths({
        examples: [{ type: 'string' }],
        const: { type: 'string' },
        default: { type: 'string' },
        enum: ['Street, Avenue'],
      }),
    ).to.deep.equal([at()]);
  });

  it('scopes a boolean schema and ignores null, numbers, and strings', () => {
    expect(paths(true)).to.deep.equal([at()]);
    expect(paths(false)).to.deep.equal([at()]);
    expect(paths(null)).to.deep.equal([]);
    expect(paths(1)).to.deep.equal([]);
    expect(paths('object')).to.deep.equal([]);
  });

  it('stops when a schema references itself', () => {
    const schema: any = { allOf: [] as unknown[] };
    schema.allOf.push(schema);
    schema.properties = { self: schema };

    expect(paths(schema)).to.deep.equal([
      at(),
      at('properties', 'self'),
      at('allOf', 0),
    ]);
  });

  it('skips combinator entries that are not schemas', () => {
    expect(
      paths({
        anyOf: ['nope', null, 1, { type: 'string' }, false],
        additionalProperties: 'false',
      }),
    ).to.deep.equal([at(), at('anyOf', 3), at('anyOf', 4)]);
  });
});
