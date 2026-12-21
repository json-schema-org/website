/**
 * Distinct values for the tooling filters.
 *
 * Accepts only the JSONPath subset those filters use:
 * `$..name(.name)*[*]?`
 *
 * Descendant steps visit own enumerable string keys (parent matches before
 * descendants). A trailing `[*]` expands one level of an array or object.
 * Script and filter expressions are rejected so values are never evaluated.
 */

type Segment =
  | { kind: 'descendant'; name: string }
  | { kind: 'child'; name: string }
  | { kind: 'wildcard' };

const PATH_ERROR =
  'Invalid path input. Expected a string of the form $..name(.name)*[*].';

const getDistinctEntries = <T, V>(
  data: T,
  path: string,
  exclude: Array<V> = [],
): Array<V> => {
  if (!data || typeof data !== 'object' || !(data instanceof Object)) {
    throw new Error('Invalid data input. Expected an object or an array.');
  }
  if (typeof path !== 'string') {
    throw new Error('Invalid path input. Expected a string.');
  }

  const values = Array.from(
    new Set<V>(queryValues(data, parseQuery(path)) as Array<V>),
  );

  return values.filter((value) => !exclude.includes(value));
};

function parseQuery(path: string): Segment[] {
  if (!path.startsWith('$..')) {
    throw new Error(PATH_ERROR);
  }

  let rest = path.slice(3);
  const rootName = readIdentifier(rest);
  if (rootName === null) {
    throw new Error(PATH_ERROR);
  }

  rest = rest.slice(rootName.length);
  const segments: Segment[] = [{ kind: 'descendant', name: rootName }];

  while (rest.startsWith('.')) {
    const name = readIdentifier(rest.slice(1));
    if (name === null) {
      throw new Error(PATH_ERROR);
    }
    segments.push({ kind: 'child', name });
    rest = rest.slice(1 + name.length);
  }

  if (rest === '[*]') {
    segments.push({ kind: 'wildcard' });
    return segments;
  }

  if (rest === '') {
    return segments;
  }

  throw new Error(PATH_ERROR);
}

function readIdentifier(input: string): string | null {
  const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(input);
  return match ? match[0] : null;
}

function queryValues(data: unknown, segments: Segment[]): unknown[] {
  let current: unknown[] = [data];

  for (const segment of segments) {
    const next: unknown[] = [];

    for (const value of current) {
      if (segment.kind === 'descendant') {
        collectDescendants(value, segment.name, next);
      } else if (segment.kind === 'child') {
        const child = readChild(value, segment.name);
        if (child.found) {
          next.push(child.value);
        }
      } else {
        collectChildren(value, next);
      }
    }

    current = next;
  }

  return current;
}

function collectDescendants(
  root: unknown,
  name: string,
  results: unknown[],
): void {
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach((element) => {
        visit(element);
      });
      return;
    }

    if (!isTraversable(value)) {
      return;
    }

    const keys = Object.keys(value);
    for (const key of keys) {
      if (key === name) {
        results.push(value[key]);
      }
    }
    for (const key of keys) {
      visit(value[key]);
    }
  };

  visit(root);
}

function collectChildren(value: unknown, results: unknown[]): void {
  if (Array.isArray(value)) {
    value.forEach((element) => {
      results.push(element);
    });
    return;
  }

  if (!isTraversable(value)) {
    return;
  }

  for (const key of Object.keys(value)) {
    results.push(value[key]);
  }
}

function readChild(
  value: unknown,
  name: string,
): { found: true; value: unknown } | { found: false } {
  if (value instanceof Object && name in value) {
    return {
      found: true,
      value: (value as Record<string, unknown>)[name],
    };
  }

  return { found: false };
}

function isTraversable(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && !Array.isArray(value) && value instanceof Object;
}

export default getDistinctEntries;
