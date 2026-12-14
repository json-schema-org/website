import { TAB_REGEX, parseTabsFromMarkdown } from '~/lib/markdownUtils';
import getFindResultsByGlobalRegExp from '~/lib/getFindResultsByGlobalRegExp';

describe('markdownUtils TAB_REGEX and parseTabsFromMarkdown', () => {
  it('parses a standard tabs group', () => {
    const markdown = [
      '[tabs-start "Language-specific info"]',
      '',
      '[tab "Python"]',
      'Python body',
      '',
      '[tab "Ruby"]',
      'Ruby body',
      '[tabs-end]',
    ].join('\n');

    expect(parseTabsFromMarkdown(markdown)).to.deep.equal({
      groupLabel: 'Language-specific info',
      tabs: [
        { label: 'Python', markdown: 'Python body' },
        { label: 'Ruby', markdown: 'Ruby body' },
      ],
    });
  });

  it('does not truncate tab content containing [table]', () => {
    const markdown = [
      '[tabs-start "Docs"]',
      '[tab "First"]',
      'See [table] for details.',
      '[tab "Second"]',
      'Second body',
      '[tabs-end]',
    ].join('\n');

    expect(parseTabsFromMarkdown(markdown).tabs).to.deep.equal([
      { label: 'First', markdown: 'See [table] for details.' },
      { label: 'Second', markdown: 'Second body' },
    ]);
  });

  it('does not truncate tab content containing [tabs]', () => {
    const markdown = [
      '[tabs-start "Docs"]',
      '[tab "First"]',
      'Use [tabs] carefully.',
      '[tabs-end]',
    ].join('\n');

    expect(parseTabsFromMarkdown(markdown).tabs).to.deep.equal([
      { label: 'First', markdown: 'Use [tabs] carefully.' },
    ]);
  });

  it('does not truncate tab content containing foo[tab] or inline foo[tab "x"]', () => {
    const markdown = [
      '[tabs-start "Docs"]',
      '[tab "First"]',
      'Example foo[tab] and foo[tab "inline"] text.',
      '[tab "Second"]',
      'Second body',
      '[tabs-end]',
    ].join('\n');

    expect(parseTabsFromMarkdown(markdown).tabs).to.deep.equal([
      {
        label: 'First',
        markdown: 'Example foo[tab] and foo[tab "inline"] text.',
      },
      { label: 'Second', markdown: 'Second body' },
    ]);
  });

  it('parses consecutive tabs on the same line and across lines', () => {
    const sameLine =
      '[tabs-start "G"][tab "First"][tab "Second"]\nSecond body\n[tabs-end]';
    expect(parseTabsFromMarkdown(sameLine).tabs).to.deep.equal([
      { label: 'First', markdown: '' },
      { label: 'Second', markdown: 'Second body' },
    ]);

    const acrossLines = [
      '[tabs-start "G"]',
      '[tab "First"]',
      '[tab "Second"]',
      'Second body',
      '[tabs-end]',
    ].join('\n');
    expect(parseTabsFromMarkdown(acrossLines).tabs).to.deep.equal([
      { label: 'First', markdown: '' },
      { label: 'Second', markdown: 'Second body' },
    ]);
  });

  it('parses final tabs without [tabs-end] and with [ tabs-end ]', () => {
    const withoutEnd = [
      '[tab "First"]',
      'First body',
      '[tab "Final"]',
      'Final body',
    ].join('\n');
    expect(parseTabsFromMarkdown(withoutEnd).tabs).to.deep.equal([
      { label: 'First', markdown: 'First body' },
      { label: 'Final', markdown: 'Final body' },
    ]);

    const spacedEnd = [
      '[tabs-start "G"]',
      '[tab "Only"]',
      'Only body',
      '[ tabs-end ]',
    ].join('\n');
    expect(parseTabsFromMarkdown(spacedEnd).tabs).to.deep.equal([
      { label: 'Only', markdown: 'Only body' },
    ]);

    const crlfSpacedTab = [
      '[tabs-start "G"]',
      '[ tab "Spaced"]',
      'Spaced body',
      '[tabs-end]',
    ].join('\r\n');
    expect(parseTabsFromMarkdown(crlfSpacedTab).tabs).to.deep.equal([
      { label: 'Spaced', markdown: 'Spaced body' },
    ]);
  });

  it('keeps label and markdown distinct when they have identical text', () => {
    const markdown = '[tabs-start "G"][tab "Python"]Python[tabs-end]';
    expect(parseTabsFromMarkdown(markdown).tabs).to.deep.equal([
      { label: 'Python', markdown: 'Python' },
    ]);

    const results = getFindResultsByGlobalRegExp(markdown, TAB_REGEX);
    expect(results).to.have.length(1);
    expect(results[0].groups).to.deep.equal([
      { name: 'label', match: 'Python', index: 22 },
      { name: 'markdown', match: 'Python', index: 30 },
    ]);
  });
});
