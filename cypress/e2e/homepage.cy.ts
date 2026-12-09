describe('Homepage', () => {
  beforeEach(() => {
    cy.viewport(1280, 720);
    cy.visit('/');
  });

  it('renders the hero headline', () => {
    cy.contains(
      'h1, h2, p, div',
      /Build more\. Break less\. Empower others\./i,
    ).should('be.visible');
  });

  it('renders primary header navigation links', () => {
    cy.get('header').within(() => {
      cy.contains('a', /Specification/i).should('be.visible');
      cy.contains('a', /Docs/i).should('be.visible');
      cy.contains('a', /Tools/i).should('be.visible');
      cy.contains('a', /Blog/i).should('be.visible');
      cy.contains('a', /Community/i).should('be.visible');
    });
  });

  it('navigates from header to Docs and Tools', () => {
    cy.get('header')
      .contains('a', /^Docs$/i)
      .click();
    cy.url({ timeout: 30000 }).should('include', '/docs');
    cy.contains('h1', 'Welcome', { timeout: 15000 }).should('be.visible');

    cy.get('header')
      .contains('a', /^Tools$/i)
      .click();
    cy.url({ timeout: 30000 }).should('include', '/tools');
    cy.contains('h1', 'JSON Schema Tooling', { timeout: 15000 }).should(
      'be.visible',
    );
  });
});
