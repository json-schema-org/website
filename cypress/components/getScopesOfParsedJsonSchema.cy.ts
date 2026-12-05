import getPartsOfJson from '~/lib/getPartsOfJson';
import getScopesOfParsedJsonSchema, {
  JsonSchemaScope,
} from '~/lib/getScopesOfParsedJsonSchema';

const scope = (jsonPath: string) => ({
  jsonPath,
  scope: JsonSchemaScope.TypeDefinition,
});

const pathsOf = (schema: unknown) =>
  getScopesOfParsedJsonSchema(schema).map((entry) => entry.jsonPath);

const at = (...segments: (string | number)[]) =>
  '$' +
  segments
    .map((segment) =>
      typeof segment === 'number' ? `[${segment}]` : `['${segment}']`,
    )
    .join('');

describe('getScopesOfParsedJsonSchema', () => {
  it('should keep the historical scope order for objects and arrays', () => {
    const schema = {
      type: 'object',
      properties: {
        name: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
      },
      patternProperties: {
        '^S_': { type: 'string' },
      },
    };

    expect(getScopesOfParsedJsonSchema(schema)).to.deep.equal([
      scope('$'),
      scope(at('properties', 'name')),
      scope(at('properties', 'tags')),
      scope(at('properties', 'tags', 'items')),
      scope(at('patternProperties', '^S_')),
    ]);
  });

  it('should scope a schema that has no nested keywords', () => {
    expect(pathsOf({ type: 'string', minLength: 1 })).to.deep.equal(['$']);
    expect(pathsOf({ type: ['string', 'null'] })).to.deep.equal(['$']);
  });

  it('should scope boolean schemas and ignore values that are not schemas', () => {
    expect(pathsOf(true)).to.deep.equal(['$']);
    expect(pathsOf(false)).to.deep.equal(['$']);
    expect(pathsOf(null)).to.deep.equal([]);
    expect(pathsOf(1)).to.deep.equal([]);
    expect(pathsOf('string')).to.deep.equal([]);
    expect(pathsOf(undefined)).to.deep.equal([]);
    expect(pathsOf([])).to.deep.equal([]);
  });

  it('should scope the published prefixItems tuple example', () => {
    // pages/understanding-json-schema/reference/array.md "Tuple validation"
    const schema = {
      type: 'array',
      prefixItems: [
        { type: 'number' },
        { type: 'string' },
        { enum: ['Street', 'Avenue', 'Boulevard'] },
        { enum: ['NW', 'NE', 'SW', 'SE'] },
      ],
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('prefixItems', 0),
      at('prefixItems', 1),
      at('prefixItems', 2),
      at('prefixItems', 3),
    ]);
  });

  it('should scope prefixItems together with items false and a schema items', () => {
    const withBooleanItems = {
      type: 'array',
      prefixItems: [{ type: 'number' }, { type: 'string' }],
      items: false,
    };
    expect(pathsOf(withBooleanItems)).to.deep.equal([
      '$',
      at('items'),
      at('prefixItems', 0),
      at('prefixItems', 1),
    ]);

    const withSchemaItems = {
      type: 'array',
      prefixItems: [{ type: 'number' }],
      items: { type: 'string' },
    };
    expect(pathsOf(withSchemaItems)).to.deep.equal([
      '$',
      at('items'),
      at('prefixItems', 0),
    ]);
  });

  it('should scope tuple items from draft-07 and additionalItems', () => {
    const schema = {
      type: 'array',
      items: [{ type: 'number' }, { type: 'string' }, false],
      additionalItems: { type: 'boolean' },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('items', 0),
      at('items', 1),
      at('items', 2),
      at('additionalItems'),
    ]);
    expect(pathsOf(schema)).to.not.include(at('items'));
  });

  it('should scope unevaluatedItems on a schema that omits type', () => {
    // array.md "Unevaluated Items", which has no `type` keyword
    const schema = {
      prefixItems: [{ type: 'string' }, { type: 'number' }],
      unevaluatedItems: false,
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('prefixItems', 0),
      at('prefixItems', 1),
      at('unevaluatedItems'),
    ]);
  });

  it('should scope contains', () => {
    const schema = {
      type: 'array',
      contains: { type: 'number' },
      minContains: 2,
    };

    expect(pathsOf(schema)).to.deep.equal(['$', at('contains')]);
  });

  it('should scope $defs and definitions when type is omitted, without inlining $ref', () => {
    const schema = {
      $defs: {
        positiveInt: { type: 'integer', minimum: 0 },
      },
      properties: {
        count: { $ref: '#/$defs/positiveInt' },
      },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('properties', 'count'),
      at('$defs', 'positiveInt'),
    ]);
  });

  it('should scope the nested combinator and definitions schema from issue 2174', () => {
    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        meta: {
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
          properties: { name: { type: 'string' } },
        },
      },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('properties', 'title'),
      at('properties', 'meta'),
      at('properties', 'meta', 'anyOf', 0),
      at('properties', 'meta', 'anyOf', 0, 'properties', 'published'),
      at('properties', 'meta', 'anyOf', 1),
      at('definitions', 'authorInfo'),
      at('definitions', 'authorInfo', 'properties', 'name'),
    ]);
    expect(pathsOf(schema)).to.not.include(
      at('properties', 'meta', 'anyOf', 1, 'properties', 'name'),
    );
  });

  it('should scope allOf, anyOf, oneOf, and not without a root type', () => {
    const schema = {
      allOf: [{ properties: { a: { type: 'string' } } }],
      anyOf: [{ type: 'number' }, false],
      oneOf: [{ type: 'object' }],
      not: { type: 'null' },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('allOf', 0),
      at('allOf', 0, 'properties', 'a'),
      at('anyOf', 0),
      at('anyOf', 1),
      at('oneOf', 0),
      at('not'),
    ]);
  });

  it('should scope if, then, and else from the conditionals reference', () => {
    const schema = {
      type: 'object',
      properties: {
        country: { enum: ['United States of America', 'Canada'] },
      },
      if: {
        properties: {
          country: { const: 'United States of America' },
        },
      },
      then: {
        properties: {
          postal_code: { pattern: '[0-9]{5}(-[0-9]{4})?' },
        },
      },
      else: {
        properties: {
          postal_code: { pattern: '[A-Z][0-9][A-Z] [0-9][A-Z][0-9]' },
        },
      },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('properties', 'country'),
      at('if'),
      at('if', 'properties', 'country'),
      at('then'),
      at('then', 'properties', 'postal_code'),
      at('else'),
      at('else', 'properties', 'postal_code'),
    ]);
  });

  it('should scope schema-valued dependencies and skip property-name arrays', () => {
    const schema = {
      type: 'object',
      dependencies: {
        credit_card: ['billing_address'],
        billing_address: {
          properties: { credit_card: { type: 'string' } },
        },
        optional: true,
      },
      dependentSchemas: {
        name: { properties: { nickname: { type: 'string' } } },
      },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('dependentSchemas', 'name'),
      at('dependentSchemas', 'name', 'properties', 'nickname'),
      at('dependencies', 'billing_address'),
      at('dependencies', 'billing_address', 'properties', 'credit_card'),
      at('dependencies', 'optional'),
    ]);
    expect(pathsOf(schema)).to.not.include(at('dependencies', 'credit_card'));
  });

  it('should scope the published patternProperties and propertyNames examples', () => {
    expect(
      pathsOf({
        type: 'object',
        patternProperties: {
          '^S_': { type: 'string' },
          '^I_': { type: 'integer' },
        },
      }),
    ).to.deep.equal([
      '$',
      at('patternProperties', '^S_'),
      at('patternProperties', '^I_'),
    ]);

    expect(
      pathsOf({
        type: 'object',
        propertyNames: { pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
      }),
    ).to.deep.equal(['$', at('propertyNames')]);
  });

  it('should scope additionalProperties and unevaluatedProperties schemas', () => {
    expect(
      pathsOf({
        type: 'object',
        properties: { name: { type: 'string' } },
        additionalProperties: { type: 'number' },
        unevaluatedProperties: false,
      }),
    ).to.deep.equal([
      '$',
      at('properties', 'name'),
      at('additionalProperties'),
      at('unevaluatedProperties'),
    ]);
  });

  it('should scope the published contentSchema example', () => {
    const schema = {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: {
        data: {
          type: 'string',
          contentMediaType: 'application/json',
          contentEncoding: 'base64',
          contentSchema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              age: { type: 'integer' },
            },
            required: ['name', 'age'],
          },
        },
      },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('properties', 'data'),
      at('properties', 'data', 'contentSchema'),
      at('properties', 'data', 'contentSchema', 'properties', 'name'),
      at('properties', 'data', 'contentSchema', 'properties', 'age'),
    ]);
  });

  it('should not treat examples, const, default, or enum objects as schemas', () => {
    const schema = {
      type: 'object',
      examples: [
        { type: 'object', properties: { leaked: { type: 'string' } } },
      ],
      properties: {
        address: {
          examples: [{ street: { type: 'string' } }],
          const: { type: 'object', properties: { a: { type: 'number' } } },
          default: { properties: { b: true } },
          enum: [{ type: 'string' }],
        },
      },
    };

    expect(pathsOf(schema)).to.deep.equal(['$', at('properties', 'address')]);
  });

  it('should ignore keyword values that are the wrong shape', () => {
    const schema = {
      properties: null,
      items: null,
      allOf: 'nope',
      prefixItems: { type: 'string' },
      dependencies: null,
      additionalProperties: 'no',
      contains: ['not', 'a', 'schema'],
    };

    expect(pathsOf(schema)).to.deep.equal(['$']);
  });

  it('should skip non-schema entries inside prefixItems and keep boolean entries', () => {
    const schema = {
      prefixItems: [{ type: 'string' }, 'nope', false],
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('prefixItems', 0),
      at('prefixItems', 2),
    ]);
  });

  it('should stop when a schema contains itself', () => {
    const schema: any = { type: 'object', properties: {} };
    schema.properties.self = schema;
    schema.allOf = [schema];

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('properties', 'self'),
      at('allOf', 0),
    ]);
  });

  it('should scope the half-closed tuple example that nests $defs', () => {
    // array.md, the "my-tuple" schema
    const schema = {
      $id: 'https://example.com/my-tuple',
      type: 'array',
      prefixItems: [{ type: 'boolean' }, { type: 'string' }],
      $defs: {
        closed: {
          $anchor: 'closed',
          $ref: '#',
          unevaluatedItems: false,
        },
      },
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('$defs', 'closed'),
      at('$defs', 'closed', 'unevaluatedItems'),
      at('prefixItems', 0),
      at('prefixItems', 1),
    ]);
  });

  it('should line prefixItems scopes up with the editor token paths', () => {
    const schema = {
      type: 'array',
      prefixItems: [
        { type: 'number' },
        { type: 'string' },
        { enum: ['Street', 'Avenue', 'Boulevard'] },
        { enum: ['NW', 'NE', 'SW', 'SE'] },
      ],
      items: false,
    };
    const source = JSON.stringify(schema, null, 2).split('\n').join('');
    const scopePaths = new Set(pathsOf(schema));
    const keywords = getPartsOfJson(source)
      .filter(
        (part) =>
          part.type === 'objectProperty' &&
          scopePaths.has(part.parentJsonPath || ''),
      )
      .map((part) => `${part.parentJsonPath} ${part.match}`);

    expect(keywords).to.deep.equal([
      `${at()} type`,
      `${at()} prefixItems`,
      `${at('prefixItems', 0)} type`,
      `${at('prefixItems', 1)} type`,
      `${at('prefixItems', 2)} enum`,
      `${at('prefixItems', 3)} enum`,
      `${at()} items`,
    ]);
  });

  it('should compose the nested keywords in one schema', () => {
    const schema = {
      $defs: {
        age: { type: 'integer', minimum: 0 },
      },
      definitions: {
        legacy: { type: 'string' },
      },
      type: 'object',
      properties: {
        name: { type: 'string' },
        address: {
          type: 'array',
          prefixItems: [{ type: 'number' }, { type: 'string' }],
          items: { type: 'string' },
          contains: { type: 'number' },
        },
      },
      dependentSchemas: {
        name: { properties: { nickname: { type: 'string' } } },
      },
      dependencies: {
        credit_card: ['billing_address'],
        billing_address: {
          properties: { credit_card: { type: 'string' } },
        },
      },
      allOf: [{ not: { type: 'null' } }],
      anyOf: [{ type: 'object' }],
      oneOf: [
        {
          if: { type: 'object' },
          then: { minProperties: 1 },
          else: false,
        },
      ],
      unevaluatedProperties: false,
      propertyNames: { type: 'string' },
      additionalProperties: false,
    };

    expect(pathsOf(schema)).to.deep.equal([
      '$',
      at('properties', 'name'),
      at('properties', 'address'),
      at('properties', 'address', 'items'),
      at('properties', 'address', 'prefixItems', 0),
      at('properties', 'address', 'prefixItems', 1),
      at('properties', 'address', 'contains'),
      at('$defs', 'age'),
      at('definitions', 'legacy'),
      at('dependentSchemas', 'name'),
      at('dependentSchemas', 'name', 'properties', 'nickname'),
      at('allOf', 0),
      at('allOf', 0, 'not'),
      at('anyOf', 0),
      at('oneOf', 0),
      at('oneOf', 0, 'if'),
      at('oneOf', 0, 'then'),
      at('oneOf', 0, 'else'),
      at('additionalProperties'),
      at('unevaluatedProperties'),
      at('propertyNames'),
      at('dependencies', 'billing_address'),
      at('dependencies', 'billing_address', 'properties', 'credit_card'),
    ]);
  });
});
