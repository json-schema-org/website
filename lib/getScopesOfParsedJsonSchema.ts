export enum JsonSchemaScope {
  TypeDefinition = 'type-definition',
}

export type JsonSchemaPathWithScope = {
  jsonPath: string;
  scope: JsonSchemaScope;
};

const scopeAt = (jsonPath: string): JsonSchemaPathWithScope => ({
  jsonPath,
  scope: JsonSchemaScope.TypeDefinition,
});

const isRecord = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isSchema = (value: unknown): boolean =>
  typeof value === 'boolean' || isRecord(value);

const appendSchema = (
  scopes: JsonSchemaPathWithScope[],
  value: unknown,
  jsonPath: string,
  seen: WeakSet<object>,
) => {
  if (!isSchema(value)) return;
  scopes.push(...getScopesOfParsedJsonSchema(value, jsonPath, seen));
};

const appendSchemaArray = (
  scopes: JsonSchemaPathWithScope[],
  value: unknown,
  jsonPath: string,
  seen: WeakSet<object>,
) => {
  if (!Array.isArray(value)) return;
  value.forEach((entry, index) => {
    appendSchema(scopes, entry, `${jsonPath}[${index}]`, seen);
  });
};

const appendSchemaMap = (
  scopes: JsonSchemaPathWithScope[],
  value: unknown,
  jsonPath: string,
  seen: WeakSet<object>,
) => {
  if (!isRecord(value)) return;
  Object.keys(value).forEach((key) => {
    appendSchema(scopes, value[key], `${jsonPath}['${key}']`, seen);
  });
};

const nestedSchemaKeywords = [
  'additionalProperties',
  'unevaluatedProperties',
  'propertyNames',
  'additionalItems',
  'unevaluatedItems',
  'contains',
  'not',
  'if',
  'then',
  'else',
] as const;

const combinatorKeywords = ['allOf', 'anyOf', 'oneOf'] as const;

export default function getScopesOfParsedJsonSchema(
  parsedJsonSchema: any,
  jsonPath = '$',
  seen: WeakSet<object> = new WeakSet(),
): JsonSchemaPathWithScope[] {
  if (typeof parsedJsonSchema === 'boolean') {
    return [scopeAt(jsonPath)];
  }
  if (typeof parsedJsonSchema !== 'object' || parsedJsonSchema === null)
    return [];
  if (seen.has(parsedJsonSchema)) {
    return [scopeAt(jsonPath)];
  }
  seen.add(parsedJsonSchema);

  const scopes: JsonSchemaPathWithScope[] = [scopeAt(jsonPath)];

  if (parsedJsonSchema.type === 'object') {
    Object.keys(parsedJsonSchema?.properties || {}).forEach((property) => {
      scopes.push(
        ...getScopesOfParsedJsonSchema(
          parsedJsonSchema.properties?.[property],
          `${jsonPath}['properties']['${property}']`,
          seen,
        ),
      );
    });
    Object.keys(parsedJsonSchema?.patternProperties || {}).forEach(
      (property) => {
        scopes.push(
          ...getScopesOfParsedJsonSchema(
            parsedJsonSchema.patternProperties?.[property],
            `${jsonPath}['patternProperties']['${property}']`,
            seen,
          ),
        );
      },
    );
  } else if (parsedJsonSchema.type === 'array') {
    if (Array.isArray(parsedJsonSchema.items)) {
      appendSchemaArray(
        scopes,
        parsedJsonSchema.items,
        `${jsonPath}['items']`,
        seen,
      );
    } else {
      scopes.push(
        ...getScopesOfParsedJsonSchema(
          parsedJsonSchema.items,
          `${jsonPath}['items']`,
          seen,
        ),
      );
    }
    appendSchemaArray(
      scopes,
      parsedJsonSchema.prefixItems,
      `${jsonPath}['prefixItems']`,
      seen,
    );
  }

  // Tuple keywords are valid when `type` is omitted.
  if (parsedJsonSchema.type !== 'array') {
    if (Array.isArray(parsedJsonSchema.items)) {
      appendSchemaArray(
        scopes,
        parsedJsonSchema.items,
        `${jsonPath}['items']`,
        seen,
      );
    }
    appendSchemaArray(
      scopes,
      parsedJsonSchema.prefixItems,
      `${jsonPath}['prefixItems']`,
      seen,
    );
  }

  // Properties on a schema that omits `type` (common inside combinators).
  if (parsedJsonSchema.type !== 'object') {
    appendSchemaMap(
      scopes,
      parsedJsonSchema.properties,
      `${jsonPath}['properties']`,
      seen,
    );
    appendSchemaMap(
      scopes,
      parsedJsonSchema.patternProperties,
      `${jsonPath}['patternProperties']`,
      seen,
    );
  }

  combinatorKeywords.forEach((keyword) => {
    appendSchemaArray(
      scopes,
      parsedJsonSchema[keyword],
      `${jsonPath}['${keyword}']`,
      seen,
    );
  });
  nestedSchemaKeywords.forEach((keyword) => {
    appendSchema(
      scopes,
      parsedJsonSchema[keyword],
      `${jsonPath}['${keyword}']`,
      seen,
    );
  });
  appendSchemaMap(
    scopes,
    parsedJsonSchema.dependentSchemas,
    `${jsonPath}['dependentSchemas']`,
    seen,
  );
  if (isRecord(parsedJsonSchema.dependencies)) {
    Object.keys(parsedJsonSchema.dependencies).forEach((key) => {
      const dependency = parsedJsonSchema.dependencies[key];
      // `dependencies` may be an array of property names. Those are not schemas.
      if (Array.isArray(dependency)) return;
      appendSchema(
        scopes,
        dependency,
        `${jsonPath}['dependencies']['${key}']`,
        seen,
      );
    });
  }

  return scopes;
}
