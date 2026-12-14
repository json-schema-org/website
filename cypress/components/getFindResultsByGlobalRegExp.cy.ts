import getFindResultsByGlobalRegExp from '~/lib/getFindResultsByGlobalRegExp';

describe('getFindResultsByGlobalRegExp', () => {
  it('retains later capture groups when an earlier optional group is undefined', () => {
    const regex = /(?<opt>prefix-)?(?<main>[a-z]+)(-(?<suffix>\d+))?/g;
    const results = getFindResultsByGlobalRegExp('hello-42', regex);

    expect(results).to.have.length(1);
    expect(results[0].groups).to.deep.equal([
      { name: 'main', match: 'hello', index: 0 },
      { name: null, match: '-42', index: 5 },
      { name: 'suffix', match: '42', index: 6 },
    ]);
  });

  it('does not collide when multiple capture groups match the same value', () => {
    const regex = /(?<first>foo)-(?<second>foo)/g;
    const results = getFindResultsByGlobalRegExp('foo-foo', regex);

    expect(results).to.have.length(1);
    expect(results[0].groups).to.deep.equal([
      { name: 'first', match: 'foo', index: 0 },
      { name: 'second', match: 'foo', index: 4 },
    ]);
  });

  it('does not collide between an unnamed group and a named group with the same value', () => {
    const regex = /(same):(?<named>same)/g;
    const results = getFindResultsByGlobalRegExp('same:same', regex);

    expect(results).to.have.length(1);
    expect(results[0].groups).to.deep.equal([
      { name: null, match: 'same', index: 0 },
      { name: 'named', match: 'same', index: 5 },
    ]);
  });

  it('does not resolve Object.prototype keys as group names for unnamed captures', () => {
    const regex = /(toString|constructor|valueOf|hasOwnProperty)/g;
    const results = getFindResultsByGlobalRegExp(
      'toString constructor valueOf hasOwnProperty',
      regex,
    );

    expect(results).to.have.length(4);
    results.forEach((result) => {
      expect(result.groups).to.have.length(1);
      expect(result.groups[0].name).to.equal(null);
    });
  });
});
