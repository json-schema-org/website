describe('Critical Routes E2E', () => {
  beforeEach(() => {
    cy.viewport(1280, 720);
  });

  it('loads /docs and renders documentation cards including /learn', () => {
    cy.visit('/docs');
    cy.contains('h1', 'Welcome').should('be.visible');
    cy.get('a[data-test="card-link"][href="/learn"]')
      .should('be.visible')
      .and('contain', 'Get started');
    cy.get(
      'a[data-test="card-link"][href="/overview/what-is-jsonschema"]',
    ).should('be.visible');
  });

  it('loads /learn and displays learning cards', () => {
    cy.visit('/learn');
    cy.contains('h1', 'Get Started').should('be.visible');
    cy.contains('What is a schema?').should('be.visible');
    cy.contains('JSON Schema basics').should('be.visible');
    cy.contains('Create your first schema').should('be.visible');
  });

  it('loads /tools, opens Filters drawer, and filters via search input', () => {
    cy.visit('/tools');
    cy.contains('h1', 'JSON Schema Tooling').should('be.visible');
    cy.contains('button', /^Filters$/).click();
    cy.contains('h2', 'Filters').should('be.visible');
    cy.get('input[name="query"]').should('be.visible').type('ajv');
    cy.contains('button', 'Apply Filters').click();
    cy.contains(/ajv/i).should('be.visible');
  });

  it('loads /blog and renders the blog heading and post links', () => {
    cy.visit('/blog');
    cy.contains('h2', 'Welcome to the JSON Schema Blog!').should('be.visible');
    cy.get('a[href^="/blog/posts/"]').should('have.length.greaterThan', 0);
  });

  it('loads /community and renders community hero and discussions link', () => {
    cy.visit('/community');
    cy.contains('h2', /Welcome to the\s*JSON Schema Community/i).should(
      'be.visible',
    );
    cy.contains('a', 'Join Discussions')
      .should('have.attr', 'href')
      .and('include', 'github.com/orgs/json-schema-org/discussions');
  });

  it('renders /404 with not-found message and home link', () => {
    cy.visit('/404', { failOnStatusCode: false });
    cy.contains('h1', '404 - Page Not Found!').should('be.visible');
    cy.contains(/The page you were looking for doesn't exist\./).should(
      'be.visible',
    );
    cy.contains('a', 'BACK TO HOME')
      .should('be.visible')
      .and('have.attr', 'href', '/');
  });
});
