import React from 'react';
import ToolingDetailModal from '~/pages/tools/components/ToolingDetailModal';
import type { JSONSchemaTool } from '~/pages/tools/JSONSchemaTool';

const baseTool: JSONSchemaTool = {
  name: 'json-everything',
  description: 'JSON Schema implementation for .NET',
  toolingTypes: ['validator'],
  languages: ['C#'],
};

describe('ToolingDetailModal', () => {
  const originalUrl =
    window.location.pathname + window.location.search + window.location.hash;

  afterEach(() => {
    window.history.replaceState({}, '', originalUrl);
  });

  it('uses an absolute logo path so logos resolve on /tools subpaths', () => {
    window.history.pushState({}, '', '/tools/subpath');

    const toolWithLogo: JSONSchemaTool = {
      ...baseTool,
      landscape: {
        logo: 'json-everything.svg',
      },
    };

    cy.mount(<ToolingDetailModal tool={toolWithLogo} onClose={cy.stub()} />);

    cy.get('img[alt="landscape logos"]')
      .should('have.attr', 'src', '/img/tools/logos/json-everything.svg')
      .and(($img) => {
        const img = $img[0] as HTMLImageElement;
        expect(img.getAttribute('src')).to.match(/^\//);
        expect(img.complete).to.equal(true);
        expect(img.naturalWidth).to.be.greaterThan(0);
      });
  });

  it('does not render a logo image when landscape logo is absent', () => {
    cy.mount(<ToolingDetailModal tool={baseTool} onClose={cy.stub()} />);

    cy.get('img[alt="landscape logos"]').should('not.exist');
  });

  it('calls onClose when Escape is pressed', () => {
    const onClose = cy.stub().as('onClose');
    cy.mount(<ToolingDetailModal tool={baseTool} onClose={onClose} />);

    cy.get('body').trigger('keydown', { key: 'Escape' });
    cy.get('@onClose').should('have.been.calledOnce');
  });
});
