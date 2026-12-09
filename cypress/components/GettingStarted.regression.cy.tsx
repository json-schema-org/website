import React from 'react';
import GettingStarted from '~/components/GettingStarted';
import examples from '../../public/data/getting-started-examples.json';

describe('GettingStarted validation after switching schemas', () => {
  beforeEach(() => {
    cy.intercept('GET', '/data/getting-started-examples.json', {
      body: examples,
    });

    examples.forEach((example, schemaIndex) => {
      cy.readFile(`public${example.file}`).then((body) => {
        cy.intercept('GET', example.file, { body }).as(`schema${schemaIndex}`);
      });
      example.instances.forEach((instance, instanceIndex) => {
        cy.readFile(`public${instance.file}`).then((body) => {
          cy.intercept('GET', instance.file, { body }).as(
            `instance${schemaIndex}_${instanceIndex}`,
          );
        });
      });
    });

    cy.mount(<GettingStarted />);
    cy.wait(['@schema0', '@instance0_0']);
    cy.get('img[alt="green tick"]').should('be.visible');
  });

  examples.slice(1).forEach((example, index) => {
    it(`clears the previous invalid result when switching to ${example.name}`, () => {
      const invalidInstance = examples[0].instances[1];
      const validInstance = example.instances[0];

      cy.get('select').eq(1).select(invalidInstance.file);
      cy.wait('@instance0_1');
      cy.contains(invalidInstance.details).should('be.visible');
      cy.get('img[alt="red cross"]').should('be.visible');

      cy.get('select#Examples').select(example.file);
      cy.wait([`@schema${index + 1}`, `@instance${index + 1}_0`]);

      cy.get('select').eq(1).should('have.value', validInstance.file);
      cy.contains(validInstance.details).should('be.visible');
      cy.get('img[alt="green tick"]').should('be.visible');
      cy.contains(invalidInstance.details).should('not.exist');
      cy.get('img[alt="red cross"]').should('not.exist');
    });
  });
});
