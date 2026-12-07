import React from 'react';
import GettingStarted from '~/components/GettingStarted';

const examplesManifest = [
  {
    name: 'Getting started basic schema',
    default: true,
    file: '/data/getting-started-examples/schemas/default.json',
    instances: [
      {
        name: 'Valid instance',
        default: true,
        valid: true,
        file: '/data/getting-started-examples/instances/default-ok.json',
        details: 'This is a valid JSON instance for the provided JSON Schema',
      },
      {
        name: 'Invalid instance',
        default: false,
        valid: false,
        file: '/data/getting-started-examples/instances/default-ko.json',
        details: 'Invalid: The value of price property must be a number',
      },
    ],
  },
  {
    name: 'Getting started extended schema',
    default: false,
    file: '/data/getting-started-examples/schemas/default-extended.json',
    instances: [
      {
        name: 'Valid instance',
        default: true,
        valid: true,
        file: '/data/getting-started-examples/instances/default-extended-ok.json',
        details: 'This is a valid JSON instance for the provided JSON Schema',
      },
    ],
  },
];

const mockResponses: Record<string, unknown> = {
  '/data/getting-started-examples.json': examplesManifest,
  '/data/getting-started-examples/schemas/default.json': {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'Product',
    type: 'object',
  },
  '/data/getting-started-examples/instances/default-ok.json': {
    productId: 1,
    price: 12.5,
  },
  '/data/getting-started-examples/instances/default-ko.json': {
    productId: 1,
    price: 'invalid',
  },
  '/data/getting-started-examples/schemas/default-extended.json': {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'Extended Product',
    type: 'object',
  },
  '/data/getting-started-examples/instances/default-extended-ok.json': {
    productId: 2,
    price: 25,
  },
};

describe('GettingStarted Component', () => {
  beforeEach(() => {
    cy.stub(window, 'fetch').callsFake((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      const payload = mockResponses[url];
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(payload),
      } as Response);
    });
    cy.mount(<GettingStarted />);
  });

  it('renders the default schema, instance, and valid result', () => {
    cy.get('#Examples').should(
      'have.value',
      '/data/getting-started-examples/schemas/default.json',
    );
    cy.contains(
      'This is a valid JSON instance for the provided JSON Schema',
    ).should('be.visible');
    cy.get('img[alt="green tick"]').should('be.visible');
  });

  it('updates validation result when switching schema after selecting an invalid instance', () => {
    // Select invalid instance for the first schema
    cy.get('select')
      .eq(1)
      .select('/data/getting-started-examples/instances/default-ko.json');
    cy.contains('Invalid: The value of price property must be a number').should(
      'be.visible',
    );
    cy.get('img[alt="red cross"]').should('be.visible');

    // Switch to another schema whose default instance is valid
    cy.get('#Examples').select(
      '/data/getting-started-examples/schemas/default-extended.json',
    );

    cy.get('select')
      .eq(1)
      .should(
        'have.value',
        '/data/getting-started-examples/instances/default-extended-ok.json',
      );
    cy.contains(
      'This is a valid JSON instance for the provided JSON Schema',
    ).should('be.visible');
    cy.get('img[alt="green tick"]').should('be.visible');
    cy.get('img[alt="red cross"]').should('not.exist');
  });
});
