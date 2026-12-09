import React from 'react';
import { checkHasContent, transformMarkdownLinks } from '~/lib/markdownUtils';

describe('checkHasContent', () => {
  it('returns false for null or undefined', () => {
    expect(checkHasContent(null as any)).to.be.false;
    expect(checkHasContent(undefined as any)).to.be.false;
  });

  it('returns true for strings and numbers', () => {
    expect(checkHasContent('text')).to.be.true;
    expect(checkHasContent(123)).to.be.true;
  });

  it('handles empty elements', () => {
    const empty = <th></th>;
    expect(checkHasContent(empty)).to.be.false;
  });

  it('handles single child elements without crashing', () => {
    const single = <th>Single</th>;
    expect(checkHasContent(single)).to.be.true;
  });

  it('handles arrays of children', () => {
    const multiple = (
      <tr>
        <th>One</th>
        <th>Two</th>
      </tr>
    );
    expect(checkHasContent(multiple)).to.be.true;
  });

  it('handles deeply nested content', () => {
    const nested = (
      <div>
        <span>
          <strong>Deep</strong>
        </span>
      </div>
    );
    expect(checkHasContent(nested)).to.be.true;
  });

  it('handles deeply nested empty elements', () => {
    const nestedEmpty = (
      <div>
        <span></span>
      </div>
    );
    expect(checkHasContent(nestedEmpty)).to.be.false;
  });
});

describe('transformMarkdownLinks', () => {
  it('transforms full reference-style links', () => {
    const md =
      'See [JSON Schema][js] for details.\n\n[js]: https://json-schema.org/';
    expect(transformMarkdownLinks(md).trim()).to.equal(
      'See [JSON Schema](https://json-schema.org/) for details.',
    );
  });

  it('transforms collapsed reference-style links ([text][])', () => {
    const md = 'Test via [vitest][].\n\n[Vitest]: https://vitest.dev/';
    expect(transformMarkdownLinks(md).trim()).to.equal(
      'Test via [vitest](https://vitest.dev/).',
    );
  });

  it('trims trailing whitespace/CR from link definitions', () => {
    const md = 'Read [spec][].\r\n\r\n[spec]: https://json-schema.org/  \r\n';
    expect(transformMarkdownLinks(md).trim()).to.equal(
      'Read [spec](https://json-schema.org/).',
    );
  });

  it('leaves unmatched reference links unchanged', () => {
    const md = 'Unknown [missing][] link.';
    expect(transformMarkdownLinks(md)).to.equal('Unknown [missing][] link.');
  });
});
