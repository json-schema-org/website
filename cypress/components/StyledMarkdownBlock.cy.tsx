import React from 'react';
import { StyledMarkdownBlock } from '~/components/StyledMarkdownBlock';
import {
  createSafeMarkdownElement,
  isAllowedMarkdownHref,
  sanitizeMarkdownHtmlProps,
} from '~/lib/markdownSafety';
import mockNextRouter from '../plugins/mockNextRouterUtils';

describe('isAllowedMarkdownHref', () => {
  it('allows http, https, mailto, fragments, and relative references', () => {
    expect(isAllowedMarkdownHref('https://example.com/docs')).to.equal(true);
    expect(isAllowedMarkdownHref('HTTP://example.com/docs')).to.equal(true);
    expect(isAllowedMarkdownHref('http://example.com')).to.equal(true);
    expect(isAllowedMarkdownHref('mailto:hello@example.com')).to.equal(true);
    expect(
      isAllowedMarkdownHref('MAILTO:hello@example.com?subject=Hi'),
    ).to.equal(true);
    expect(isAllowedMarkdownHref('#section')).to.equal(true);
    expect(isAllowedMarkdownHref('?page=2')).to.equal(true);
    expect(isAllowedMarkdownHref('/understanding-json-schema')).to.equal(true);
    expect(isAllowedMarkdownHref('./guides/example')).to.equal(true);
    expect(isAllowedMarkdownHref('../guides/example')).to.equal(true);
    expect(isAllowedMarkdownHref('guides/example')).to.equal(true);
    expect(isAllowedMarkdownHref(' https://example.com/docs ')).to.equal(true);
    expect(isAllowedMarkdownHref('https&#58;//example.com/docs')).to.equal(
      true,
    );
    expect(isAllowedMarkdownHref('https://example.com\u2028/docs')).to.equal(
      true,
    );
    expect(isAllowedMarkdownHref('https://example.com\u2029/docs')).to.equal(
      true,
    );
  });

  it('rejects javascript, data, other schemes, and protocol-relative URLs', () => {
    expect(isAllowedMarkdownHref('javascript:alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('JAVASCRIPT:alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref(' java\tscript:alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('java\nscript:alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('javascript&#58;alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('javascript&#x3a;alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('javascript&colon;alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('java&#9;script:alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('java&Tab;script:alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('java&NewLine;script:alert(1)')).to.equal(
      false,
    );
    expect(isAllowedMarkdownHref('%6Aavascript:alert(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('data:text/html,hi')).to.equal(false);
    expect(isAllowedMarkdownHref('DATA:text/html,hi')).to.equal(false);
    expect(isAllowedMarkdownHref('data:image/png;base64,aaaa')).to.equal(false);
    expect(isAllowedMarkdownHref('vbscript:msgbox(1)')).to.equal(false);
    expect(isAllowedMarkdownHref('ftp://example.com/a')).to.equal(false);
    expect(isAllowedMarkdownHref('file:///etc/passwd')).to.equal(false);
    expect(isAllowedMarkdownHref('blob:https://example.com/uuid')).to.equal(
      false,
    );
    expect(isAllowedMarkdownHref('//evil.example/phish')).to.equal(false);
    expect(isAllowedMarkdownHref('\\\\evil.example')).to.equal(false);
    expect(isAllowedMarkdownHref('/\\evil.example')).to.equal(false);
  });

  it('rejects empty, non-string, and undecodable values', () => {
    expect(isAllowedMarkdownHref(null)).to.equal(false);
    expect(isAllowedMarkdownHref(undefined)).to.equal(false);
    expect(isAllowedMarkdownHref(1)).to.equal(false);
    expect(isAllowedMarkdownHref('')).to.equal(false);
    expect(isAllowedMarkdownHref(' \n\t ')).to.equal(false);
    expect(isAllowedMarkdownHref('%')).to.equal(false);
    expect(isAllowedMarkdownHref('&#x110000;')).to.equal(false);
  });
});

describe('sanitizeMarkdownHtmlProps', () => {
  it('returns an empty object when props are missing', () => {
    expect(sanitizeMarkdownHtmlProps(null)).to.deep.equal({});
    expect(sanitizeMarkdownHtmlProps(undefined)).to.deep.equal({});
  });

  it('drops event handlers, srcdoc, and unsafe URLs and keeps safe attributes', () => {
    expect(
      sanitizeMarkdownHtmlProps({
        src: 'https://example.com/a.png',
        href: 'javascript:alert(1)',
        action: 'https://example.com/post',
        formAction: '/submit',
        poster: 'ftp://example.com/p.jpg',
        cite: '#source',
        background: 'mailto:a@b.c',
        'xlink:href': 'https://example.com/icon.svg',
        xlinkHref: 'data:image/png;base64,aaaa',
        srcDoc: '<script>alert(1)</script>',
        onerror: 'alert(1)',
        onClick: 'alert(1)',
        alt: 'diagram',
        className: 'rounded',
        srcSet: true,
      }),
    ).to.deep.equal({
      src: 'https://example.com/a.png',
      action: 'https://example.com/post',
      formAction: '/submit',
      cite: '#source',
      background: 'mailto:a@b.c',
      'xlink:href': 'https://example.com/icon.svg',
      alt: 'diagram',
      className: 'rounded',
    });
  });
});

describe('createSafeMarkdownElement', () => {
  it('strips tags that are not on the allowlist, including their children', () => {
    expect(createSafeMarkdownElement('script', {}, 'NO_SCRIPT')).to.equal(null);
    expect(createSafeMarkdownElement('SCRIPT', null, 'NO_SCRIPT')).to.equal(
      null,
    );
    expect(createSafeMarkdownElement('object', { data: 'https://x' })).to.equal(
      null,
    );
    expect(
      createSafeMarkdownElement(
        'form',
        { action: 'javascript:alert(1)' },
        'go',
      ),
    ).to.equal(null);
  });

  it('renders allowed tags, drops an iframe without a safe src, and keeps component overrides', () => {
    const block = createSafeMarkdownElement(
      'div',
      { className: 'ok', onclick: 'alert(1)' },
      'hello',
    );
    const iframe = createSafeMarkdownElement('iframe', {
      src: 'https://example.com/embed',
      srcdoc: '<p>injected</p>',
    });
    const bareIframe = createSafeMarkdownElement('iframe', {
      src: 'javascript:alert(1)',
    });
    const upperIframe = createSafeMarkdownElement('IFRAME', {
      srcDoc: '<p>x</p>',
    });
    const image = createSafeMarkdownElement('img', {
      src: 'ftp://example.com/a.png',
      alt: 'gone',
    });
    const Custom = ({ children }: { children?: React.ReactNode }) => (
      <em data-custom='1'>{children}</em>
    );
    const custom = createSafeMarkdownElement(Custom, null, 'kept');

    expect(bareIframe).to.equal(null);
    expect(upperIframe).to.equal(null);

    cy.mount(
      <div>
        {block}
        {iframe}
        {image}
        {custom}
      </div>,
    );
    cy.get('div.ok')
      .should('have.text', 'hello')
      .and('not.have.attr', 'onclick');
    cy.get('iframe')
      .should('have.attr', 'src', 'https://example.com/embed')
      .and('not.have.attr', 'srcdoc');
    cy.get('img')
      .should('have.attr', 'alt', 'gone')
      .and('not.have.attr', 'src');
    cy.get('em[data-custom="1"]').should('have.text', 'kept');
  });
});

describe('StyledMarkdownBlock', () => {
  beforeEach(() => {
    mockNextRouter();
  });

  it('neutralises javascript and data links and keeps allowed schemes', () => {
    const blockedLabels = [
      'blocked javascript',
      'blocked uppercase scheme',
      'blocked data text',
      'blocked data image',
      'blocked raw data',
      'blocked tab scheme',
      'blocked ftp',
      'blocked file',
      'blocked blob',
      'blocked protocol relative',
      'blocked backslash',
    ];

    cy.mount(
      <div data-cy='markdown'>
        <StyledMarkdownBlock
          markdown={[
            '[blocked javascript](javascript:alert(1))',
            '[blocked uppercase scheme](JAVASCRIPT:alert(1))',
            '[blocked data text](data:text/html,hi)',
            '[blocked data image](data:image/png;base64,aaaa)',
            '<a href="data:image/svg+xml,xxxx">blocked raw data</a>',
            '<a href="java&#9;script:alert(1)">blocked tab scheme</a>',
            '[blocked ftp](ftp://example.com/a)',
            '[blocked file](file:///etc/passwd)',
            '[blocked blob](blob:https://example.com/uuid)',
            '[blocked protocol relative](//evil.example/phish)',
            '<a href="/\\evil.example">blocked backslash</a>',
            '[allowed secure](https://example.com/docs)',
            '[allowed cleartext](http://example.com/docs)',
            '[allowed mail](mailto:hello@example.com)',
            '[allowed root](/understanding-json-schema)',
            '[allowed hash](#section)',
            '[allowed relative](guides/example)',
            '',
            'See *italic* and **bold**.',
            '',
            '![diagram](/icons/star.svg)',
          ].join('\n\n')}
        />
      </div>,
    );

    cy.document().then((doc) => {
      blockedLabels.forEach((label) => {
        const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
        let found = false;
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent || '';
          if (!text.includes(label)) continue;
          found = true;
          const parent = walker.currentNode.parentElement;
          expect(parent && parent.closest('a'), label).to.equal(null);
        }
        expect(found, label).to.equal(true);
      });
    });
    cy.get('[data-cy=markdown] a[href^="javascript:"]').should('not.exist');
    cy.get('[data-cy=markdown] a[href^="data:"]').should('not.exist');
    cy.get('[data-cy=markdown] a[href^="ftp:"]').should('not.exist');
    cy.get('[data-cy=markdown] a[href^="file:"]').should('not.exist');
    cy.get('[data-cy=markdown] a[href^="blob:"]').should('not.exist');
    cy.get('[data-cy=markdown] a[href^="//"]').should('not.exist');

    cy.contains('a', 'allowed secure')
      .should('have.attr', 'href', 'https://example.com/docs')
      .and('have.attr', 'target', '_blank')
      .and('have.attr', 'rel', 'noopener noreferrer')
      .and('have.class', 'text-blue-500');
    cy.contains('a', 'allowed cleartext').should(
      'have.attr',
      'href',
      'http://example.com/docs',
    );
    cy.contains('a', 'allowed mail').should(
      'have.attr',
      'href',
      'mailto:hello@example.com',
    );
    cy.contains('a', 'allowed root').should(
      'have.attr',
      'href',
      '/understanding-json-schema',
    );
    cy.contains('a', 'allowed hash').should('have.attr', 'href', '#section');
    cy.contains('a', 'allowed relative')
      .should('have.attr', 'href', 'guides/example')
      .and('have.attr', 'target', '_blank');
    cy.get('[data-cy=markdown] em').should('have.text', 'italic');
    cy.get('[data-cy=markdown] strong').should('contain.text', 'bold');
    cy.get('[data-cy=markdown] img[alt="diagram"]').should(
      'have.attr',
      'src',
      '/icons/star.svg',
    );
  });

  it('strips disallowed raw HTML and still renders custom tags', () => {
    cy.mount(
      <div data-cy='markdown'>
        <StyledMarkdownBlock
          markdown={[
            'Before',
            '<script>MARKDOWN_SCRIPT_PAYLOAD</script>',
            '<iframe src="javascript:alert(1)"></iframe>',
            '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
            '<object data="https://evil.example">object body</object>',
            '<embed src="https://evil.example">',
            '<form action="javascript:alert(1)"><button>submit form</button></form>',
            '<style>body{display:none}</style>',
            '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
            '<base href="https://evil.example/">',
            '<link rel="stylesheet" href="https://evil.example/x.css">',
            '<svg onload="alert(1)"><script>SVG_SCRIPT</script><path d="M0 0" /></svg>',
            '<img src="javascript:alert(1)" onerror="alert(1)" alt="bad image">',
            '<img srcset="javascript:alert(1) 1x" alt="bad srcset">',
            '<img srcset="https://example.com/a.png 1x, data:text/html,hi 2x" alt="mixed srcset">',
            '<img srcset="https://example.com/a.png 1x, /icons/star.svg 2x" alt="good srcset">',
            '<div onclick="alert(1)" style="background-image:url(javascript:alert(1))">still here</div>',
            '<iframe src="https://example.com/embed" srcdoc="<p>injected</p>" allow="camera; microphone" sandbox="allow-scripts"></iframe>',
            '',
            '<Infobox label="Note">Info body</Infobox>',
            '<Warning label="Careful">Warn body</Warning>',
            '<Star label="New in draft 6" />',
            '<StarInline label="Inline star" />',
            '<specialBox>Special body</specialBox>',
            '<details><summary>Summary title</summary>Details body</details>',
            '<userevent type="tracked"><span>Tracked event</span></userevent>',
            'After',
          ].join('\n\n')}
        />
      </div>,
    );

    cy.contains('Before').should('exist');
    cy.contains('After').should('exist');
    cy.get('[data-cy=markdown] script').should('not.exist');
    cy.contains('MARKDOWN_SCRIPT_PAYLOAD').should('not.exist');
    cy.contains('SVG_SCRIPT').should('not.exist');
    cy.contains('object body').should('not.exist');
    cy.contains('submit form').should('not.exist');
    cy.get(
      '[data-cy=markdown] object, [data-cy=markdown] embed, [data-cy=markdown] form, [data-cy=markdown] style, [data-cy=markdown] meta, [data-cy=markdown] base, [data-cy=markdown] link',
    ).should('not.exist');
    cy.get('[data-cy=markdown] iframe[src^="javascript:"]').should('not.exist');
    cy.get('[data-cy=markdown] iframe[srcdoc]').should('not.exist');
    cy.get('[data-cy=markdown] iframe').should('have.length', 1);
    cy.get('[data-cy=markdown] iframe').should(
      'have.attr',
      'src',
      'https://example.com/embed',
    );
    cy.get('[data-cy=markdown] iframe').should('have.attr', 'sandbox', '');
    cy.get('[data-cy=markdown] iframe').should('not.have.attr', 'allow');
    cy.get('[data-cy=markdown] svg').should('exist');
    cy.get('[data-cy=markdown] path').should('exist');
    cy.get('[data-cy=markdown] img[alt="bad image"]').should(
      'not.have.attr',
      'src',
    );
    cy.get('[data-cy=markdown] img[alt="bad srcset"]').should(
      'not.have.attr',
      'srcset',
    );
    cy.get('[data-cy=markdown] img[alt="mixed srcset"]').should(
      'not.have.attr',
      'srcset',
    );
    cy.get('[data-cy=markdown] img[alt="good srcset"]').should(
      'have.attr',
      'srcset',
      'https://example.com/a.png 1x, /icons/star.svg 2x',
    );
    cy.contains('still here').should('not.have.attr', 'onclick');
    cy.contains('still here').should('not.have.attr', 'style');

    cy.contains('Info body').should('exist');
    cy.contains('Note').should('exist');
    cy.contains('Warn body').should('exist');
    cy.contains('Careful').should('exist');
    cy.contains('New in draft 6').should('exist');
    cy.contains('Inline star').should('exist');
    cy.contains('Special body')
      .closest('[class*=border-blue-500]')
      .should('exist');
    cy.get('summary').should('contain.text', 'Summary title');
    cy.get('details').should('contain.text', 'Details body');
    cy.contains('Tracked event').should('have.class', 'tracked');
  });

  it('keeps markdown footnote text in the footer', () => {
    cy.mount(
      <div data-cy='markdown'>
        <StyledMarkdownBlock
          markdown={[
            'This page introduces[^1] specific notation.',
            '',
            '[^1]: The footnote text should still render.',
          ].join('\n')}
        />
      </div>,
    );

    cy.get('[data-cy=markdown] footer').should(
      'contain.text',
      'The footnote text should still render.',
    );
  });
});
