import getFindResultsByGlobalRegExp from '~/lib/getFindResultsByGlobalRegExp';

describe('getFindResultsByGlobalRegExp', () => {
  it('throws when input is an array or regex lacks global flag', () => {
    expect(() =>
      getFindResultsByGlobalRegExp([] as unknown as string, /a/g),
    ).to.throw('array used for regular expression!');
    expect(() => getFindResultsByGlobalRegExp('abc', /a/)).to.throw(
      'has no global flag',
    );
  });

  it('continues capturing groups after undefined optional capture groups', () => {
    const res1 = getFindResultsByGlobalRegExp(
      'bar',
      /(?<opt>foo)?(?<req>bar)/g,
    );
    expect(res1).to.deep.equal([
      {
        match: 'bar',
        index: 0,
        groups: [{ name: 'req', match: 'bar', index: 0 }],
      },
    ]);

    const res2 = getFindResultsByGlobalRegExp('bc', /(a)?(b)(?<tail>c)/g);
    expect(res2).to.deep.equal([
      {
        match: 'bc',
        index: 0,
        groups: [
          { name: null, match: 'b', index: 0 },
          { name: 'tail', match: 'c', index: 1 },
        ],
      },
    ]);

    const res3 = getFindResultsByGlobalRegExp(
      'ab',
      /(?<first>a)(?<opt>x)?(?<last>b)/g,
    );
    expect(res3).to.deep.equal([
      {
        match: 'ab',
        index: 0,
        groups: [
          { name: 'first', match: 'a', index: 0 },
          { name: 'last', match: 'b', index: 1 },
        ],
      },
    ]);
  });

  it('does not collide when multiple groups capture identical text', () => {
    const twoNamed = getFindResultsByGlobalRegExp(
      'same-same',
      /(?<first>\w+)-(?<second>\w+)/g,
    );
    expect(twoNamed).to.deep.equal([
      {
        match: 'same-same',
        index: 0,
        groups: [
          { name: 'first', match: 'same', index: 0 },
          { name: 'second', match: 'same', index: 5 },
        ],
      },
    ]);

    const unnamedThenNamed = getFindResultsByGlobalRegExp(
      'same-same',
      new RegExp('(same)-(?<named>same)', 'g'),
    );
    expect(unnamedThenNamed).to.deep.equal([
      {
        match: 'same-same',
        index: 0,
        groups: [
          { name: null, match: 'same', index: 0 },
          { name: 'named', match: 'same', index: 5 },
        ],
      },
    ]);

    const namedThenUnnamed = getFindResultsByGlobalRegExp(
      'same-same',
      /(?<named>same)-(same)/g,
    );
    expect(namedThenUnnamed).to.deep.equal([
      {
        match: 'same-same',
        index: 0,
        groups: [
          { name: 'named', match: 'same', index: 0 },
          { name: null, match: 'same', index: 5 },
        ],
      },
    ]);
  });

  it('does not collide undefined optional groups with literal "undefined" text', () => {
    const res = getFindResultsByGlobalRegExp(
      'undefined',
      /(?<opt>missing)?(?<literal>\w+)/g,
    );
    expect(res).to.deep.equal([
      {
        match: 'undefined',
        index: 0,
        groups: [{ name: 'literal', match: 'undefined', index: 0 }],
      },
    ]);
  });

  it('avoids Object.prototype key hazards on unnamed and named capture groups', () => {
    const unnamedProto = getFindResultsByGlobalRegExp(
      'toString constructor hasOwnProperty __proto__',
      /(\w+)/g,
    );
    expect(unnamedProto.map((r) => r.groups[0].name)).to.deep.equal([
      null,
      null,
      null,
      null,
    ]);

    const namedProto = getFindResultsByGlobalRegExp(
      '__proto__ constructor',
      /(?<key>__proto__|constructor)/g,
    );
    expect(namedProto).to.deep.equal([
      {
        match: '__proto__',
        index: 0,
        groups: [{ name: 'key', match: '__proto__', index: 0 }],
      },
      {
        match: 'constructor',
        index: 10,
        groups: [{ name: 'key', match: 'constructor', index: 10 }],
      },
    ]);
  });

  it('maps capture group indices accurately past escaped parens, char classes, and lookarounds', () => {
    const res = getFindResultsByGlobalRegExp(
      '(ok)',
      new RegExp('(?<=^)[(](?:o)(?<word>\\w+)\\)', 'g'),
    );
    expect(res).to.deep.equal([
      {
        match: '(ok)',
        index: 0,
        groups: [{ name: 'word', match: 'k', index: 2 }],
      },
    ]);

    const res2 = getFindResultsByGlobalRegExp(
      '(ab)',
      /\((?<first>a)(?:b)(?<empty>z)?\)/g,
    );
    expect(res2).to.deep.equal([
      {
        match: '(ab)',
        index: 0,
        groups: [{ name: 'first', match: 'a', index: 1 }],
      },
    ]);
  });
});
