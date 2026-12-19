import getDistinctEntries from '../../pages/tools/lib/getDistinctEntries';

describe('getDistinctEntries', () => {
  const catalog = [
    {
      name: 'Alpha',
      languages: ['JavaScript', 'TypeScript'],
      toolingTypes: ['validator'],
      license: 'MIT',
      environments: ['node', 'browser'],
      supportedDialects: { draft: ['4', '7', '2020-12'] },
    },
    {
      name: 'Beta',
      toolingTypes: ['linter', 'validator'],
      license: 'Apache-2.0',
      supportedDialects: { draft: ['7'] },
      nested: {
        languages: ['Go', 'JavaScript'],
        environments: [],
      },
    },
    {
      name: 'Gamma',
      languages: [],
      toolingTypes: [],
      environments: ['cli'],
    },
  ];

  it('collects the tooling-page queries with duplicates removed', () => {
    expect(getDistinctEntries(catalog, '$..languages[*]')).to.deep.equal([
      'JavaScript',
      'TypeScript',
      'Go',
    ]);
    expect(getDistinctEntries(catalog, '$..toolingTypes[*]')).to.deep.equal([
      'validator',
      'linter',
    ]);
    expect(getDistinctEntries(catalog, '$..license')).to.deep.equal([
      'MIT',
      'Apache-2.0',
    ]);
    expect(getDistinctEntries(catalog, '$..environments[*]')).to.deep.equal([
      'node',
      'browser',
      'cli',
    ]);
    expect(
      getDistinctEntries(catalog, '$..supportedDialects.draft[*]', [
        '0',
        '1',
        '2',
        '3',
      ]),
    ).to.deep.equal(['4', '7', '2020-12']);
  });

  it('keeps the first occurrence when the same value appears again', () => {
    const data = {
      items: [
        { languages: ['b', 'a', 'b'] },
        { wrap: { languages: ['a', 'c'] } },
      ],
    };

    expect(getDistinctEntries(data, '$..languages[*]')).to.deep.equal([
      'b',
      'a',
      'c',
    ]);
  });

  it('emits a match on the current object before descendants of earlier keys', () => {
    const data = {
      a: { languages: ['x'] },
      languages: ['y', 'x'],
      b: { languages: ['z'] },
    };

    expect(getDistinctEntries(data, '$..languages[*]')).to.deep.equal([
      'y',
      'x',
      'z',
    ]);
  });

  it('walks nested objects and still expands only one wildcard level', () => {
    const inner = { languages: ['inner'] };
    const data = [
      { languages: ['js', 'ts'] },
      { languages: [inner, 'rust', inner] },
      { nested: { deeper: { languages: ['go'] } } },
    ];

    expect(getDistinctEntries(data, '$..languages[*]')).to.deep.equal([
      'js',
      'ts',
      inner,
      'rust',
      'inner',
      'go',
    ]);
    expect(getDistinctEntries(data, '$..languages')).to.deep.equal([
      ['js', 'ts'],
      [inner, 'rust', inner],
      ['inner'],
      ['go'],
    ]);
  });

  it('returns an empty list when fields are missing or arrays are empty', () => {
    expect(
      getDistinctEntries(
        [{ name: 'a' }, {}, { languages: [] }],
        '$..languages[*]',
      ),
    ).to.deep.equal([]);
    expect(getDistinctEntries([], '$..license')).to.deep.equal([]);
    expect(
      getDistinctEntries({}, '$..supportedDialects.draft[*]'),
    ).to.deep.equal([]);
    expect(
      getDistinctEntries(
        [
          { supportedDialects: { other: ['x'] } },
          { supportedDialects: null },
          { supportedDialects: { draft: null } },
          { supportedDialects: { draft: '7' } },
          { supportedDialects: { draft: [] } },
        ],
        '$..supportedDialects.draft[*]',
      ),
    ).to.deep.equal([]);
  });

  it('keeps null, empty string, and distinct primitive types', () => {
    const data = {
      license: '',
      nested: { license: null },
      flags: [true, false, 0, 1, 1, '1'],
      supportedDialects: { draft: ['4', 4] },
    };

    expect(getDistinctEntries(data, '$..license')).to.deep.equal(['', null]);
    expect(getDistinctEntries(data, '$..flags[*]')).to.deep.equal([
      true,
      false,
      0,
      1,
      '1',
    ]);
    expect(
      getDistinctEntries(data, '$..supportedDialects.draft[*]', ['4']),
    ).to.deep.equal([4]);
  });

  it('expands object values in key order and skips holes in arrays', () => {
    const sparse: Array<string | undefined> = [];
    sparse[2] = 'c';
    sparse[3] = undefined;

    expect(
      getDistinctEntries(
        { languages: { primary: 'js', secondary: 'ts' } },
        '$..languages[*]',
      ),
    ).to.deep.equal(['js', 'ts']);
    expect(
      getDistinctEntries({ languages: sparse }, '$..languages[*]'),
    ).to.deep.equal(['c', undefined]);
    expect(
      getDistinctEntries({ languages: [undefined, 'a'] }, '$..languages[*]'),
    ).to.deep.equal([undefined, 'a']);
  });

  it('ignores inherited and non-enumerable descendant keys', () => {
    const inherited = Object.create({ languages: ['hidden'] }) as {
      languages?: string[];
    };
    inherited.languages = ['own'];

    const onlyPrototype = Object.create({ languages: ['hidden'] });
    const nonEnumerable: {
      languages?: string[];
      visible?: { languages: string[] };
    } = {};
    Object.defineProperty(nonEnumerable, 'languages', {
      value: ['hidden-nonenum'],
      enumerable: false,
    });
    nonEnumerable.visible = { languages: ['shown'] };

    expect(getDistinctEntries(inherited, '$..languages[*]')).to.deep.equal([
      'own',
    ]);
    expect(getDistinctEntries(onlyPrototype, '$..languages[*]')).to.deep.equal(
      [],
    );
    expect(getDistinctEntries(nonEnumerable, '$..languages[*]')).to.deep.equal([
      'shown',
    ]);
  });

  it('reads an inherited child property after a descendant match', () => {
    const child = Object.create({ draft: ['inherited'] }) as {
      own?: boolean;
    };
    child.own = true;
    const data = {
      supportedDialects: child,
      extra: { supportedDialects: { draft: ['own'] } },
    };

    expect(
      getDistinctEntries(data, '$..supportedDialects.draft[*]'),
    ).to.deep.equal(['inherited', 'own']);
  });

  it('dedupes object values by reference and excludes by strict equality', () => {
    const shared = { name: 'custom' };
    const data = [
      { license: shared },
      { license: shared },
      { license: { name: 'custom' } },
      { license: 'MIT' },
    ];

    const licenses = getDistinctEntries(data, '$..license');
    expect(licenses).to.have.length(3);
    expect(licenses[0]).to.equal(shared);
    expect(licenses[2]).to.equal('MIT');

    expect(
      getDistinctEntries(data, '$..license', [shared, 'MIT']),
    ).to.deep.equal([{ name: 'custom' }]);
  });

  it('rejects data and paths it cannot traverse safely', () => {
    expect(() =>
      getDistinctEntries(
        null as unknown as Record<string, unknown>,
        '$..license',
      ),
    ).to.throw('Invalid data input. Expected an object or an array.');
    expect(() =>
      getDistinctEntries(
        'nope' as unknown as Record<string, unknown>,
        '$..license',
      ),
    ).to.throw('Invalid data input. Expected an object or an array.');
    expect(() =>
      getDistinctEntries(Object.create(null), '$..languages[*]'),
    ).to.throw('Invalid data input. Expected an object or an array.');
    expect(() => getDistinctEntries({}, 5 as unknown as string)).to.throw(
      'Invalid path input. Expected a string.',
    );
    expect(() => getDistinctEntries({}, '')).to.throw(
      'Invalid path input. Expected a string of the form $..name(.name)*[*].',
    );
    expect(() => getDistinctEntries({}, '$.license')).to.throw(
      'Invalid path input. Expected a string of the form $..name(.name)*[*].',
    );
    expect(() => getDistinctEntries({ a: [1] }, '$..a[?(@>0)]')).to.throw(
      'Invalid path input. Expected a string of the form $..name(.name)*[*].',
    );
    expect(() => getDistinctEntries({}, '$..languages[*].name')).to.throw(
      'Invalid path input. Expected a string of the form $..name(.name)*[*].',
    );
  });
});
