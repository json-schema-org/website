import React from 'react';
import ToolingDetailModal from '../../pages/tools/components/ToolingDetailModal';
import type {
  BowtieData,
  JSONSchemaTool,
} from '../../pages/tools/JSONSchemaTool';

const longDescription =
  '@adobe/jsonschema2md provides scripts to turn JSON Schema files into readable Markdown documentation, ready for consumption on GitHub or processed using Jekyll or other static site generators. Supports JSON Schema 2019-09 (partial).';

const adobeTool: JSONSchemaTool = {
  name: '@adobe/jsonschema2md',
  description: longDescription,
  toolingTypes: ['documentation'],
  languages: ['JavaScript'],
  license: 'Apache-2.0',
  source: 'https://github.com/adobe/jsonschema2md',
  maintainers: [
    { name: 'Tobias Bocanegra', username: 'tripodsan', platform: 'github' },
  ],
  supportedDialects: { draft: ['2019-09'] },
  toolingListingNotes: 'Partial support for JSON Schema 2019-09',
};

const obsoleteTool: JSONSchemaTool = {
  ...adobeTool,
  name: '@adobe/jsonschema2md-obsolete-package',
  status: 'obsolete',
};

const logoTool: JSONSchemaTool = {
  ...adobeTool,
  name: '@organization/json-schema-documentation-generator',
  landscape: { logo: 'json-everything.svg' },
};

const viewports = [
  { width: 320, height: 800, label: '320px' },
  { width: 375, height: 812, label: '375px' },
  { width: 768, height: 1024, label: '768px' },
  { width: 1280, height: 900, label: 'desktop' },
];

const textRects = (element: HTMLElement) => {
  const range = document.createRange();
  const rects: DOMRect[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    if (node.textContent?.trim()) {
      range.selectNodeContents(node);
      rects.push(...Array.from(range.getClientRects()));
    }
    node = walker.nextNode();
  }
  return rects;
};

const overlaps = (a: DOMRect, b: DOMRect) =>
  !(
    a.right <= b.left + 1 ||
    a.left >= b.right - 1 ||
    a.bottom <= b.top + 1 ||
    a.top >= b.bottom - 1
  );

const mountModal = (
  tool: JSONSchemaTool = adobeTool,
  props: Partial<React.ComponentProps<typeof ToolingDetailModal>> = {},
) => {
  const onClose = cy.spy().as('onClose');
  cy.mount(
    <div>
      <header
        data-testid='page-header'
        className='fixed top-0 z-[170] h-36 w-full bg-white'
      >
        Navbar
      </header>
      <ToolingDetailModal tool={tool} onClose={onClose} {...props} />
    </div>,
  );
};

const expectTextClearOfCloseButton = (selector: string) => {
  cy.get(selector).then(($el) => {
    cy.get('button[aria-label="Close"]').then(($button) => {
      const button = $button[0].getBoundingClientRect();
      const rects = textRects($el[0]);
      expect(rects.length, `${selector} has text`).to.be.greaterThan(0);
      rects.forEach((rect) => {
        expect(
          overlaps(rect, button),
          `${selector} overlaps the close button`,
        ).to.equal(false);
      });
    });
  });
};

describe('ToolingDetailModal', () => {
  viewports.forEach(({ width, height, label }) => {
    it(`keeps the title and description clear of the close button at ${label}`, () => {
      cy.viewport(width, height);
      mountModal();

      cy.get('[role="dialog"]').should('have.attr', 'aria-modal', 'true');
      cy.get('#tool-detail-title').should('contain', adobeTool.name);
      cy.get('button[aria-label="Close"]').should('be.visible');

      cy.get('[role="dialog"]').then(($dialog) => {
        const dialog = $dialog[0].getBoundingClientRect();
        expect(dialog.right).to.be.at.most(width + 1);
        expect(dialog.left).to.be.at.least(-1);
        expect(dialog.width).to.be.greaterThan(0);
      });

      expectTextClearOfCloseButton('#tool-detail-title');
      expectTextClearOfCloseButton('#tool-detail-title + p');

      cy.get('button[aria-label="Close"]').then(($button) => {
        const button = $button[0];
        const rect = button.getBoundingClientRect();
        const top = document.elementFromPoint(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
        );
        expect(
          button.contains(top),
          'close button is painted above the navbar',
        ).to.equal(true);
      });
    });
  });

  it('wraps a long title instead of growing past the mobile viewport', () => {
    cy.viewport(320, 800);
    mountModal();

    cy.get('[role="dialog"]').then(($dialog) => {
      const dialog = $dialog[0].getBoundingClientRect();
      expect(dialog.width).to.be.closeTo(320 * (10 / 12), 2);
    });

    cy.get('#tool-detail-title').then(($title) => {
      const rects = textRects($title[0]);
      expect(rects.length).to.be.greaterThan(1);
    });
  });

  it('keeps an obsolete tag and a logo from colliding with the close button', () => {
    cy.viewport(320, 800);
    mountModal(obsoleteTool);
    expectTextClearOfCloseButton('#tool-detail-title');
    cy.contains('obsolete').should('be.visible');

    mountModal(logoTool);
    cy.get('img[alt="landscape logos"]').should('be.visible');
    expectTextClearOfCloseButton('#tool-detail-title');
    expectTextClearOfCloseButton('#tool-detail-title + p');
  });

  it('can be focused and activated with the close button', () => {
    cy.viewport(375, 812);
    mountModal();

    cy.get('button[aria-label="Close"]').focus();
    cy.focused().should('have.attr', 'aria-label', 'Close');
    cy.get('button[aria-label="Close"]').click();
    cy.get('@onClose').should('have.been.calledOnce');
  });

  it('closes when Escape is pressed', () => {
    cy.viewport(375, 812);
    mountModal();

    cy.get('button[aria-label="Close"]').focus();
    cy.document().then((doc) => {
      doc.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      );
    });
    cy.get('@onClose').should('not.have.been.called');
    cy.document().then((doc) => {
      doc.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
    });
    cy.get('@onClose').should('have.been.calledOnce');
  });

  it('closes when the backdrop is clicked', () => {
    cy.viewport(375, 812);
    mountModal();

    cy.get('.fixed.inset-0.bg-black').click('topLeft', { force: true });
    cy.get('@onClose').should('have.been.calledOnce');
  });

  it('uses the light and dark dialog colors', () => {
    cy.viewport(375, 812);
    mountModal();
    cy.get('[role="dialog"]')
      .should('have.class', 'bg-white')
      .and('have.class', 'dark:bg-slate-800');
    cy.get('[role="dialog"]').should(
      'have.css',
      'background-color',
      'rgb(255, 255, 255)',
    );

    cy.mount(
      <div className='dark'>
        <ToolingDetailModal tool={adobeTool} onClose={cy.spy()} />
      </div>,
    );
    cy.get('[role="dialog"]').should(
      'have.css',
      'background-color',
      'rgb(30, 41, 59)',
    );
    expectTextClearOfCloseButton('#tool-detail-title');
    expectTextClearOfCloseButton('#tool-detail-title + p');
  });

  it('gives a wrapped obsolete tag vertical space beside the title', () => {
    cy.viewport(320, 800);
    mountModal(obsoleteTool);
    cy.get('#tool-detail-title').should('have.class', 'gap-y-1');
  });

  it('shows optional tool details and bowtie badges', () => {
    cy.viewport(375, 812);
    cy.intercept('GET', /img\.shields\.io\/endpoint/, (req) => {
      const target = decodeURIComponent(
        new URL(req.url).searchParams.get('url') || '',
      );
      if (target.includes('network-error')) {
        req.reply({ forceNetworkError: true });
      } else if (target.includes('error-badge')) {
        req.reply({ statusCode: 502, body: 'unavailable' });
      } else {
        req.reply({ statusCode: 200, body: 'ok', delay: 200 });
      }
    });

    const detailedTool: JSONSchemaTool = {
      ...adobeTool,
      homepage: 'https://example.com/jsonschema2md',
      compliance: {
        config: {
          docs: 'https://example.com/compliance',
          instructions: 'Enable the compliance flag.',
        },
      },
      creators: [
        { name: 'Ada Lovelace', username: 'ada', platform: 'github' },
        { username: 'anonymous', platform: 'gitlab' },
        { name: 'No Handle' },
      ],
      maintainers: [
        { name: 'Grace Hopper', username: 'grace', platform: 'github' },
        { username: 'unnamed', platform: 'github' },
        { name: 'Local Only' },
      ],
      supportedDialects: {
        draft: ['2019-09', '2020-12'],
        additional: [
          {
            name: 'OpenAPI 3.1',
            source: 'https://example.com/openapi',
          },
        ],
      },
      environments: ['node', 'browser'],
      dependsOnValidators: ['https://github.com/ajv-validator/ajv'],
      landscape: { logo: 'json-everything.svg', optOut: true },
    };

    const bowtieData: BowtieData = {
      id: 'javascript-ajv',
      dialects: ['https://json-schema.org/draft/2020-12/schema'],
      badges_urls: {
        supported_versions: 'https://bowtie.report/badges/supported.json',
        compliance: {
          'draft-2020-12': 'https://bowtie.report/badges/error-badge.json',
          'draft-07': 'https://bowtie.report/badges/network-error.json',
        },
      },
    };

    mountModal(detailedTool, { bowtieData });

    cy.get('.animate-pulse').should('exist');

    cy.contains('h3', 'Homepage')
      .parent()
      .find('a')
      .should('have.attr', 'href', detailedTool.homepage);
    cy.contains('h3', 'Compliance')
      .parent()
      .should('contain.text', 'Enable the compliance flag.')
      .find('a')
      .should('have.attr', 'href', 'https://example.com/compliance');
    cy.get('[data-testid="styled-markdown"]').should(
      'have.text',
      adobeTool.toolingListingNotes,
    );
    cy.contains('h3', 'Creators')
      .parent()
      .within(() => {
        cy.contains('li', 'Ada Lovelace')
          .find('a')
          .should('have.attr', 'href', 'https://github.com/ada');
        cy.contains('li', 'N.A.')
          .find('a')
          .should('have.attr', 'href', 'https://gitlab.com/anonymous');
        cy.contains('li', 'No Handle').find('a').should('not.exist');
      });
    cy.contains('h3', 'Maintainers')
      .parent()
      .within(() => {
        cy.contains('li', 'Grace Hopper')
          .find('a')
          .should('have.attr', 'href', 'https://github.com/grace');
        cy.contains('li', 'N.A.').should('contain.text', '@unnamed');
        cy.contains('li', 'Local Only').find('a').should('not.exist');
      });
    cy.contains('h3', 'Supported Dialects')
      .parent()
      .within(() => {
        cy.contains('2019-09');
        cy.contains('2020-12');
        cy.contains('li', 'OpenAPI 3.1')
          .find('a')
          .should('have.attr', 'href', 'https://example.com/openapi');
      });
    cy.contains('h3', 'Bowtie Report')
      .parent()
      .within(() => {
        cy.contains('Supported Versions:');
        cy.contains('Compliance:');
        cy.contains('a', 'View detailed report').should(
          'have.attr',
          'href',
          'https://bowtie.report/#/implementations/javascript-ajv',
        );
      });
    cy.get('.text-red-500').should('have.length', 2);
    cy.get('.text-red-500').should('contain', 'Failed to load badge');
    cy.get('img[alt="Bowtie Badge"]').scrollIntoView();
    cy.get('img[alt="Bowtie Badge"]').should('be.visible');
    cy.contains('h3', 'Environments')
      .parent()
      .should('contain.text', 'node')
      .and('contain.text', 'browser');
    cy.contains('h3', 'Bowtie Identifier')
      .parent()
      .should('contain.text', 'javascript-ajv');
    cy.contains('h3', 'Depends On Validators')
      .parent()
      .find('a')
      .should('have.attr', 'href', 'https://github.com/ajv-validator/ajv');
    cy.contains('h3', 'Landscape').parent().should('contain.text', 'Yes');
  });
});
