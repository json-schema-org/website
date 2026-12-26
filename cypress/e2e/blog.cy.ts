describe('Blog page', () => {
  beforeEach(() => {
    cy.viewport(1280, 720);
    cy.visit('/blog');
  });

  it('paginates through blog posts', () => {
    cy.contains('h2', 'Welcome to the JSON Schema Blog!').should('be.visible');
    cy.contains(/Page 1 of \d+/).should('be.visible');

    cy.contains('button', 'Previous').should('be.disabled');
    cy.contains('button', 'Next').should('not.be.disabled').click();

    cy.contains(/Page 2 of \d+/).should('be.visible');
    cy.contains('button', 'Previous').should('not.be.disabled').click();
    cy.contains(/Page 1 of \d+/).should('be.visible');
  });

  it('filters blog posts by category and resets to All', () => {
    cy.get('button[value="Engineering"]').click();
    cy.location('search').should('eq', '?type=Engineering');
    cy.contains(/Page 1 of \d+/).should('be.visible');

    cy.get('button[value="All"]').click();
    cy.location('search').should('eq', '');
    cy.contains(/Page 1 of \d+/).should('be.visible');
  });
});
