import React from 'react';
import { AlgoliaSearch } from '../../pages/index.page';

describe('AlgoliaSearch Component', () => {
  it('should render with accessible attributes and trigger DocSearch on click and keyboard events', () => {
    cy.mount(<AlgoliaSearch />);

    cy.get('.herobtn')
      .should('have.attr', 'role', 'button')
      .and('have.attr', 'tabindex', '0')
      .and('have.attr', 'aria-label', 'Search');

    cy.get('.DocSearch-Button').then(($btn) => {
      cy.stub($btn[0], 'click').as('docSearchClick');
    });

    cy.get('.herobtn').click();
    cy.get('@docSearchClick').should('have.been.calledOnce');

    cy.get('.herobtn').trigger('keydown', { key: 'Enter' });
    cy.get('@docSearchClick').should('have.been.calledTwice');

    cy.get('.herobtn').trigger('keydown', { key: ' ' });
    cy.get('@docSearchClick').should('have.been.calledThrice');

    cy.get('.herobtn').trigger('keydown', { key: 'Escape' });
    cy.get('@docSearchClick').should('have.been.calledThrice');

    // Unmount to trigger useEffect cleanup
    cy.mount(<div />);
    cy.get('.herobtn').should('not.exist');
  });
});
