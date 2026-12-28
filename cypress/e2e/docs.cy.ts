describe('Docs and Learn sidebar navigation', () => {
  beforeEach(() => {
    cy.viewport(1280, 720);
  });

  it('navigates within /docs using the sidebar', () => {
    cy.visit('/docs');
    cy.contains('h1', 'Welcome').should('be.visible');

    cy.get('[data-test="desktop-sidebar"]')
      .contains('a', 'What is JSON Schema?')
      .should('be.visible')
      .click();

    cy.location('pathname').should('eq', '/overview/what-is-jsonschema');
    cy.contains('h1', 'What is JSON Schema?').should('be.visible');
  });

  it('navigates within /learn using the sidebar', () => {
    cy.visit('/learn');
    cy.contains('h1', 'Get Started').should('be.visible');

    cy.get('[data-test="desktop-sidebar"]')
      .contains('a', 'JSON Schema glossary')
      .should('be.visible')
      .click();

    cy.location('pathname').should('eq', '/learn/glossary');
    cy.contains('h1', /Glossary/i).should('be.visible');
  });
});
