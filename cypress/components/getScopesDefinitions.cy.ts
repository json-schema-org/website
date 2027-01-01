import getScopesOfParsedJsonSchema from '~/lib/getScopesOfParsedJsonSchema';

// builds the json path the parser uses, e.g. at('$defs', 'name') -> $['$defs']['name']
const at = (...segments: (string | number)[]) =>
  `$${segments
    .map((segment) =>
      typeof segment === 'number' ? `[${segment}]` : `['${segment}']`,
    )
    .join('')}`;

const paths = (schema: unknown) =>
  getScopesOfParsedJsonSchema(schema).map((entry) => entry.jsonPath);

describe('getScopesOfParsedJsonSchema definitions', () => {
  it('scopes the name schema in the published $defs example without inlining $ref', () => {
    // https://github.com/json-schema-org/website/issues/2012
    const result = paths({
      $id: 'https://example.com/schemas/customer',
      type: 'object',
      properties: {
        first_name: { $ref: '#/$defs/name' },
        last_name: { $ref: '#/$defs/name' },
        shipping_address: { $ref: '/schemas/address' },
        billing_address: { $ref: '/schemas/address' },
      },
      required: [
        'first_name',
        'last_name',
        'shipping_address',
        'billing_address',
      ],
      $defs: {
        name: { type: 'string' },
      },
    });

    expect(result).to.deep.equal([
      at(),
      at('properties', 'first_name'),
      at('properties', 'last_name'),
      at('properties', 'shipping_address'),
      at('properties', 'billing_address'),
      at('$defs', 'name'),
    ]);
  });

  it('scopes properties inside a draft-04 definitions entry', () => {
    expect(
      paths({
        type: 'object',
        properties: {
          meta: { $ref: '#/definitions/authorInfo' },
        },
        definitions: {
          authorInfo: {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          },
        },
      }),
    ).to.deep.equal([
      at(),
      at('properties', 'meta'),
      at('definitions', 'authorInfo'),
      at('definitions', 'authorInfo', 'properties', 'name'),
    ]);
  });

  it('scopes nested definitions and boolean schemas, including when type is omitted', () => {
    expect(
      paths({
        $defs: {
          address: {
            type: 'object',
            properties: {
              street: { type: 'string' },
            },
            $defs: {
              extra: false,
            },
          },
          untyped: {
            properties: {
              skippedUntilNestedPropertyWalk: { type: 'string' },
            },
          },
        },
        definitions: {
          flag: true,
        },
      }),
    ).to.deep.equal([
      at(),
      at('$defs', 'address'),
      at('$defs', 'address', 'properties', 'street'),
      at('$defs', 'address', '$defs', 'extra'),
      at('$defs', 'untyped'),
      at('$defs', 'untyped', 'properties', 'skippedUntilNestedPropertyWalk'),
      at('definitions', 'flag'),
    ]);
  });

  it('does not follow a $ref cycle between definitions', () => {
    expect(
      paths({
        $defs: {
          alice: { $ref: '#/$defs/bob' },
          bob: { $ref: '#/$defs/alice' },
        },
      }),
    ).to.deep.equal([at(), at('$defs', 'alice'), at('$defs', 'bob')]);
  });

  it('stops when a definition points back at the parent schema', () => {
    const schema: any = { definitions: {} };
    schema.definitions.loop = schema;

    expect(paths(schema)).to.deep.equal([at(), at('definitions', 'loop')]);
  });

  it('ignores definitions that are not a map of schemas', () => {
    expect(
      paths({
        $defs: [{ type: 'string' }],
        definitions: 'nope',
      }),
    ).to.deep.equal([at()]);
  });

  it('keeps combinator scopes and does not walk tuple items', () => {
    const result = paths({
      anyOf: [{ type: 'string' }],
      type: 'array',
      items: [{ type: 'number' }],
      $defs: { name: { type: 'string' } },
    });

    expect(result).to.deep.equal([
      at(),
      at('items'),
      at('anyOf', 0),
      at('$defs', 'name'),
    ]);
    expect(result).to.not.include(at('items', 0));
  });

  it('scopes a boolean schema at the root and ignores non-schemas', () => {
    expect(paths(false)).to.deep.equal([at()]);
    expect(paths(null)).to.deep.equal([]);
    expect(paths(1)).to.deep.equal([]);
  });
});
