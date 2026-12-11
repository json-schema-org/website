import React from 'react';
import { AlgoliaSearch } from '../../pages/index.page';

describe('AlgoliaSearch Component', () => {
  it('should render with accessible attributes and trigger DocSearch on click and keyboard events', () => {
    cy.mount(<AlgoliaSearch />);

    const searchBtn = cy.get('.herobtn');
    searchBtn
      .should('have.attr', 'role', 'button')
      .and('have.attr', 'tabindex', '0')
      .and('have.attr', 'aria-label', 'Search');

    cy.get('.DocSearch-Button').then(($btn) => {
      const clickSpy = cy.spy($btn[0], 'click').as('docSearchClick');

      cy.get('.herobtn').click();
      cy.wrap(clickSpy).should('have.been.calledOnce');

      cy.get('.herobtn').trigger('keydown', { key: 'Enter' });
      cy.wrap(clickSpy).should('have.been.calledTwice');

      cy.get('.herobtn').trigger('keydown', { key: ' ' });
      cy.wrap(clickSpy).should('have.been.calledThrice');
    });
  });
});
