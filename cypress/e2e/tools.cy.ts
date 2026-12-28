describe('Tools page', () => {
  beforeEach(() => {
    cy.viewport(1280, 720);
    cy.intercept('GET', 'https://bowtie.report/**', {
      statusCode: 200,
      body: {},
    });
  });

  it('searches and filters tools, syncs URL query, and opens/closes ToolingDetailModal', () => {
    cy.visit('/tools');
    cy.contains('h1', 'JSON Schema Tooling').should('be.visible');
    cy.location('search').should('include', 'groupBy=toolingTypes');

    cy.contains('button', /^Filters$/).click();
    cy.get('input[name="query"]').should('be.visible').type('JsonSchema.Net');
    cy.contains('button', /^Apply Filters$/).click();

    cy.location('search').should('include', 'query=JsonSchema.Net');
    cy.contains('table:visible td', 'JsonSchema.Net').should('be.visible');

    cy.contains('table:visible td', 'JsonSchema.Net').click();
    cy.contains('h2', 'JsonSchema.Net').should('be.visible');
    cy.contains('https://github.com/gregsdennis/json-everything').should(
      'be.visible',
    );

    cy.get('body').type('{esc}');
    cy.contains('h2', 'JsonSchema.Net').should('not.exist');

    cy.contains('button', /^Filters$/).click();
    cy.contains('button', /^Clear Filters$/).click();
    cy.location('search').should('include', 'query=');
    cy.location('search').should('not.include', 'JsonSchema.Net');
  });

  it('hydrates filter state from URL query parameters', () => {
    cy.visit('/tools?query=JsonSchema.Net');
    cy.contains('table:visible td', 'JsonSchema.Net').should('be.visible');

    cy.contains('button', /^Filters$/).click();
    cy.get('input[name="query"]').should('have.value', 'JsonSchema.Net');
  });
});
