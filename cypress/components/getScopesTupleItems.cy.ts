import getScopesOfParsedJsonSchema from '~/lib/getScopesOfParsedJsonSchema';

// builds the json path the parser uses, e.g. at('prefixItems', 1) -> $['prefixItems'][1]
const at = (...segments: (string | number)[]) =>
  `$${segments
    .map((segment) =>
      typeof segment === 'number' ? `[${segment}]` : `['${segment}']`,
    )
    .join('')}`;

const paths = (schema: unknown) =>
  getScopesOfParsedJsonSchema(schema).map((entry) => entry.jsonPath);

describe('getScopesOfParsedJsonSchema tuple items', () => {
  it('keeps a single schema-valued items keyword as one nested scope', () => {
    expect(
      paths({
        type: 'array',
        items: {
          type: 'object',
          properties: { name: { type: 'string' } },
        },
      }),
    ).to.deep.equal([at(), at('items'), at('items', 'properties', 'name')]);
  });

  it('scopes each draft-07 tuple entry and not the items array itself', () => {
    // https://github.com/json-schema-org/website/issues/2496
    const result = paths({
      type: 'array',
      items: [
        { type: 'number' },
        { type: 'string' },
        { enum: ['Street', 'Avenue', 'Boulevard'] },
        { enum: ['NW', 'NE', 'SW', 'SE'] },
      ],
      additionalItems: false,
    });

    expect(result).to.deep.equal([
      at(),
      at('items', 0),
      at('items', 1),
      at('items', 2),
      at('items', 3),
      at('additionalItems'),
    ]);
    expect(result).to.not.include(at('items'));
  });

  it('scopes the published prefixItems example, including boolean entries', () => {
    expect(
      paths({
        type: 'array',
        prefixItems: [
          { type: 'number' },
          { type: 'string' },
          { enum: ['Street', 'Avenue', 'Boulevard'] },
          { enum: ['NW', 'NE', 'SW', 'SE'] },
        ],
        items: false,
      }),
    ).to.deep.equal([
      at(),
      at('items'),
      at('prefixItems', 0),
      at('prefixItems', 1),
      at('prefixItems', 2),
      at('prefixItems', 3),
    ]);
  });

  it('scopes tuple keywords when the schema omits type', () => {
    expect(
      paths({
        items: [{ type: 'number' }, false],
        prefixItems: [{ type: 'string' }, { $ref: '#/$defs/street' }],
        $defs: {
          street: { type: 'string' },
        },
      }),
    ).to.deep.equal([
      at(),
      at('items', 0),
      at('items', 1),
      at('prefixItems', 0),
      at('prefixItems', 1),
    ]);
  });

  it('scopes a tuple entry that is itself a tuple', () => {
    expect(
      paths({
        type: 'array',
        prefixItems: [
          {
            type: 'array',
            prefixItems: [{ type: 'string' }, false],
          },
        ],
      }),
    ).to.deep.equal([
      at(),
      at('prefixItems', 0),
      at('prefixItems', 0, 'prefixItems', 0),
      at('prefixItems', 0, 'prefixItems', 1),
    ]);
  });

  it('skips tuple entries that are not schemas', () => {
    expect(
      paths({
        type: 'array',
        items: ['nope', null, 1, { type: 'string' }],
        prefixItems: { type: 'string' },
      }),
    ).to.deep.equal([at(), at('items', 3)]);
  });

  it('stops when a tuple entry points back at the parent schema', () => {
    const schema: any = { type: 'array', prefixItems: [] as unknown[] };
    schema.prefixItems.push(schema);

    expect(paths(schema)).to.deep.equal([at(), at('prefixItems', 0)]);
  });

  it('still scopes ordinary object properties in the same order', () => {
    expect(
      paths({
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        patternProperties: {
          '^S_': { type: 'string' },
        },
      }),
    ).to.deep.equal([
      at(),
      at('properties', 'name'),
      at('patternProperties', '^S_'),
    ]);
  });
});
