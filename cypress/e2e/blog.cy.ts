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
    cy.contains(/Page 1 of \d+/)
      .invoke('text')
      .then((initialText) => {
        const initialTotalPages = Number.parseInt(
          initialText.replace(/^Page \d+ of /, ''),
          10,
        );
        expect(initialTotalPages).to.be.greaterThan(1);

        cy.get('button[value="Engineering"]').click();
        cy.location('search').should('eq', '?type=Engineering');
        cy.contains('span', /Page 1 of \d+/).should(($el) => {
          const filteredTotalPages = Number.parseInt(
            $el.text().replace(/^Page \d+ of /, ''),
            10,
          );
          expect(filteredTotalPages).to.be.greaterThan(0);
          expect(filteredTotalPages).to.be.lessThan(initialTotalPages);
        });
        cy.get('section a[href^="/blog/posts/"]')
          .should('have.length.greaterThan', 0)
          .each(($card) => {
            cy.wrap($card)
              .contains('div', /^Engineering$/)
              .should('exist');
          });

        cy.get('button[value="All"]').click();
        cy.location('search').should('eq', '');
        cy.contains(`Page 1 of ${initialTotalPages}`).should('be.visible');
      });
  });
});
