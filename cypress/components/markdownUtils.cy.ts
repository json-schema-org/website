import { parseTabsFromMarkdown, TAB_REGEX } from '~/lib/markdownUtils';
import getFindResultsByGlobalRegExp from '~/lib/getFindResultsByGlobalRegExp';

describe('markdownUtils', () => {
  describe('parseTabsFromMarkdown & TAB_REGEX', () => {
    it('parses all tabs in a multi-tab group without skipping alternating tabs', () => {
      const markdown = [
        '[tabs-start "Language-specific info"]',
        '[tab "Python"]',
        'Python body',
        '[tab "Ruby"]',
        'Ruby body',
        '[tab "Objective-C"]',
        'Objective-C body',
        '[tab "Swift"]',
        'Swift body',
        '[tabs-end]',
      ].join('\n');

      const { groupLabel, tabs } = parseTabsFromMarkdown(markdown);

      expect(groupLabel).to.equal('Language-specific info');
      expect(tabs).to.deep.equal([
        { label: 'Python', markdown: 'Python body' },
        { label: 'Ruby', markdown: 'Ruby body' },
        { label: 'Objective-C', markdown: 'Objective-C body' },
        { label: 'Swift', markdown: 'Swift body' },
      ]);
    });

    it('does not truncate tab bodies containing [table], [tabs], or foo[tab]', () => {
      const markdown = [
        '[tabs-start "Brackets"]',
        '[tab "First"]',
        'Contains [table] and [tabs] and foo[tab] and [tab] inline.',
        '[tab "Second"]',
        'Second body with [table] inside.',
        '[tabs-end]',
      ].join('\n');

      const { tabs } = parseTabsFromMarkdown(markdown);

      expect(tabs).to.deep.equal([
        {
          label: 'First',
          markdown:
            'Contains [table] and [tabs] and foo[tab] and [tab] inline.',
        },
        {
          label: 'Second',
          markdown: 'Second body with [table] inside.',
        },
      ]);
    });

    it('parses a single tab before [tabs-end]', () => {
      const markdown = [
        '[tabs-start "Single"]',
        '[tab "Only"]',
        'Solo content',
        '[tabs-end]',
      ].join('\n');

      const { groupLabel, tabs } = parseTabsFromMarkdown(markdown);

      expect(groupLabel).to.equal('Single');
      expect(tabs).to.deep.equal([{ label: 'Only', markdown: 'Solo content' }]);
    });

    it('does not consume [tab so TAB_REGEX matches consecutive tabs directly', () => {
      const markdown = '[tab "A"]\nfirst\n[tab "B"]\nsecond\n[tabs-end]';
      const matches = getFindResultsByGlobalRegExp(markdown, TAB_REGEX);

      expect(matches).to.have.length(2);
      expect(matches[0].groups.find((g) => g.name === 'label')?.match).to.equal(
        'A',
      );
      expect(matches[1].groups.find((g) => g.name === 'label')?.match).to.equal(
        'B',
      );
    });
  });
});
