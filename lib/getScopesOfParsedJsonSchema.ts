export enum JsonSchemaScope {
  TypeDefinition = 'type-definition',
}

export type JsonSchemaPathWithScope = {
  jsonPath: string;
  scope: JsonSchemaScope;
};

// Maps of name -> schema. `properties` and `patternProperties` stay first so
// schemas the previous walker understood keep the same scope order.
const LEGACY_MAP_KEYWORDS = ['properties', 'patternProperties'] as const;
const MAP_KEYWORDS = ['$defs', 'definitions', 'dependentSchemas'] as const;

// Arrays of schemas. `items` is handled on its own because older drafts also
// allow a single schema there.
const ARRAY_KEYWORDS = ['prefixItems', 'allOf', 'anyOf', 'oneOf'] as const;

const SINGLE_SCHEMA_KEYWORDS = [
  'additionalProperties',
  'unevaluatedProperties',
  'propertyNames',
  'additionalItems',
  'unevaluatedItems',
  'contains',
  'contentSchema',
  'not',
  'if',
  'then',
  'else',
] as const;

const scopeAt = (jsonPath: string): JsonSchemaPathWithScope => ({
  jsonPath,
  scope: JsonSchemaScope.TypeDefinition,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// A JSON Schema is an object or a boolean. Arrays and other JSON values are
// data (enum entries, examples, property-dependency lists) and are not scopes.
const isSchema = (value: unknown): boolean =>
  typeof value === 'boolean' || isRecord(value);

const collectScopes = (
  schema: unknown,
  jsonPath: string,
  seen: WeakSet<object>,
): JsonSchemaPathWithScope[] => {
  if (typeof schema === 'boolean') return [scopeAt(jsonPath)];
  if (!isRecord(schema)) return [];
  // Cyclic documents (a subschema pointing at an ancestor) still get a scope
  // for this path, but the walk stops so it cannot recurse forever.
  if (seen.has(schema)) return [scopeAt(jsonPath)];
  seen.add(schema);

  const scopes: JsonSchemaPathWithScope[] = [scopeAt(jsonPath)];
  const append = (value: unknown, childPath: string) => {
    scopes.push(...collectScopes(value, childPath, seen));
  };
  const appendMap = (keyword: string) => {
    const map = schema[keyword];
    if (!isRecord(map)) return;
    Object.keys(map).forEach((key) => {
      append(map[key], `${jsonPath}['${keyword}']['${key}']`);
    });
  };

  LEGACY_MAP_KEYWORDS.forEach(appendMap);

  // `items` is one schema, or a tuple of schemas in draft-04 through 2019-09.
  // The array itself is not a schema, so it does not get its own scope.
  const items = schema.items;
  if (Array.isArray(items)) {
    items.forEach((subschema, index) => {
      append(subschema, `${jsonPath}['items'][${index}]`);
    });
  } else if (isSchema(items)) {
    append(items, `${jsonPath}['items']`);
  }

  MAP_KEYWORDS.forEach(appendMap);

  ARRAY_KEYWORDS.forEach((keyword) => {
    const list = schema[keyword];
    if (!Array.isArray(list)) return;
    list.forEach((subschema, index) => {
      append(subschema, `${jsonPath}['${keyword}'][${index}]`);
    });
  });

  SINGLE_SCHEMA_KEYWORDS.forEach((keyword) => {
    const subschema = schema[keyword];
    if (!isSchema(subschema)) return;
    append(subschema, `${jsonPath}['${keyword}']`);
  });

  // Draft-04/07 `dependencies` values are either a schema (`dependentSchemas`)
  // or an array of property names (`dependentRequired`). Only schemas are walked.
  const dependencies = schema.dependencies;
  if (isRecord(dependencies)) {
    Object.keys(dependencies).forEach((key) => {
      const value = dependencies[key];
      if (!isSchema(value)) return;
      append(value, `${jsonPath}['dependencies']['${key}']`);
    });
  }

  return scopes;
};

// Scopes are paths into the schema document as written. A local `$ref` is not
// inlined: the target is scoped where it is defined (`$defs` / `definitions`).
export default function getScopesOfParsedJsonSchema(
  parsedJsonSchema: any,
  jsonPath = '$',
): JsonSchemaPathWithScope[] {
  return collectScopes(parsedJsonSchema, jsonPath, new WeakSet());
}
