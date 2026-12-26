describe('Homepage', () => {
  beforeEach(() => {
    cy.viewport(1280, 720);
    cy.visit('/');
  });

  it('renders the hero section and primary CTA links', () => {
    cy.contains('h1', /Build more\. Break less\. Empower others\./i).should(
      'be.visible',
    );

    cy.contains('a', 'Getting started')
      .should('be.visible')
      .and('have.attr', 'href', '/learn');

    cy.contains('a', 'Join Slack')
      .should('be.visible')
      .and('have.attr', 'href', 'https://json-schema.org/slack')
      .and('have.attr', 'target', '_blank');
  });

  it('renders Open Graph and Twitter Card meta tags in document head', () => {
    cy.title().should('eq', 'JSON Schema');

    cy.get('head meta[name="description"]').should(
      'have.attr',
      'content',
      'JSON Schema enables the confident and reliable use of the JSON data format.',
    );

    cy.get('head meta[property="og:type"]').should(
      'have.attr',
      'content',
      'website',
    );
    cy.get('head meta[property="og:site_name"]').should(
      'have.attr',
      'content',
      'JSON Schema',
    );
    cy.get('head meta[property="og:title"]').should(
      'have.attr',
      'content',
      'JSON Schema',
    );
    cy.get('head meta[property="og:description"]').should(
      'have.attr',
      'content',
      'JSON Schema enables the confident and reliable use of the JSON data format.',
    );
    cy.get('head meta[property="og:image"]')
      .should('have.attr', 'content')
      .and('include', '/img/what-is-json-schema.png');

    cy.get('head meta[name="twitter:card"]').should(
      'have.attr',
      'content',
      'summary_large_image',
    );
    cy.get('head meta[name="twitter:site"]').should(
      'have.attr',
      'content',
      '@jsonschema',
    );
    cy.get('head meta[name="twitter:title"]').should(
      'have.attr',
      'content',
      'JSON Schema',
    );
    cy.get('head meta[name="twitter:description"]').should(
      'have.attr',
      'content',
      'JSON Schema enables the confident and reliable use of the JSON data format.',
    );
  });

  it('navigates from Getting started CTA to /learn', () => {
    cy.contains('a', 'Getting started').click();
    cy.location('pathname').should('eq', '/learn');
    cy.contains('h1', 'Get Started').should('be.visible');
  });
});
