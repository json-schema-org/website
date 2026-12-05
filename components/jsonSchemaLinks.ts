const jsonSchemaReferences: Record<string, Record<string, string>> = {
  objectProperty: {
    type: '/understanding-json-schema/reference/type',
    properties: '/understanding-json-schema/reference/object#properties',
    pattern: '/understanding-json-schema/reference/string#regexp',
    minimum: '/understanding-json-schema/reference/numeric#range',
    exclusiveMinimum: '/understanding-json-schema/reference/numeric#range',
    maximum: '/understanding-json-schema/reference/numeric#range',
    exclusiveMaximum: '/understanding-json-schema/reference/numeric#range',
    minLength: '/understanding-json-schema/reference/string#length',
    maxLength: '/understanding-json-schema/reference/string#length',
    enum: '/understanding-json-schema/reference/enum',
    const: '/understanding-json-schema/reference/const',
    title: '/understanding-json-schema/reference/annotations',
    description: '/understanding-json-schema/reference/annotations',
    default: '/understanding-json-schema/reference/annotations',
    examples: '/understanding-json-schema/reference/annotations',
    readOnly: '/understanding-json-schema/reference/annotations',
    writeOnly: '/understanding-json-schema/reference/annotations',
    deprecated: '/understanding-json-schema/reference/annotations',
    $comment: '/understanding-json-schema/reference/comments',
    $id: '/understanding-json-schema/basics#declaring-a-unique-identifier',
    $schema: '/understanding-json-schema/basics#declaring-a-json-schema',
    $anchor: '/understanding-json-schema/structuring#anchor',
    $ref: '/understanding-json-schema/structuring#dollarref',
    // Draft-04/07 name for the keyword documented as `$defs`.
    $defs: '/understanding-json-schema/structuring#defs',
    definitions: '/understanding-json-schema/structuring#defs',
    format: '/understanding-json-schema/reference/type#format',
    multipleOf: '/understanding-json-schema/reference/numeric#multiples',
    required: '/understanding-json-schema/reference/object#required',
    patternProperties:
      '/understanding-json-schema/reference/object#patternProperties',
    additionalProperties:
      '/understanding-json-schema/reference/object#additionalproperties',
    unevaluatedProperties:
      '/understanding-json-schema/reference/object#unevaluatedproperties',
    propertyNames: '/understanding-json-schema/reference/object#propertyNames',
    minProperties: '/understanding-json-schema/reference/object#size',
    maxProperties: '/understanding-json-schema/reference/object#size',
    dependentRequired:
      '/understanding-json-schema/reference/conditionals#dependentRequired',
    dependentSchemas:
      '/understanding-json-schema/reference/conditionals#dependentSchemas',
    // Draft-04/07 keyword split into dependentRequired and dependentSchemas.
    dependencies:
      '/understanding-json-schema/reference/conditionals#dependentSchemas',
    items: '/understanding-json-schema/reference/array#items',
    prefixItems: '/understanding-json-schema/reference/array#tupleValidation',
    additionalItems:
      '/understanding-json-schema/reference/array#additionalitems',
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
    contentMediaType:
      '/understanding-json-schema/reference/non_json_data#contentmediatype-and-contentencoding',
    contentEncoding:
      '/understanding-json-schema/reference/non_json_data#contentmediatype-and-contentencoding',
    contentSchema:
      '/understanding-json-schema/reference/non_json_data#contentschema',
  },
  stringValue: {
    '"null"': '/understanding-json-schema/reference/null',
    '"integer"': '/understanding-json-schema/reference/numeric#integer',
    '"string"': '/understanding-json-schema/reference/string',
    '"object"': '/understanding-json-schema/reference/object',
    '"number"': '/understanding-json-schema/reference/numeric#number',
    '"array"': '/understanding-json-schema/reference/array',
    '"boolean"': '/understanding-json-schema/reference/boolean',
  },
};

export default jsonSchemaReferences;
