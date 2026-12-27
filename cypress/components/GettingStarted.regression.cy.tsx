import React from 'react';
import JSZip from 'jszip';
import { ThemeProvider } from 'next-themes';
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

  it('downloads examples zip and handles zip errors', () => {
    cy.window().then((win) => {
      cy.spy(win.console, 'log').as('consoleLog');
    });
    cy.spy(JSZip.prototype, 'generateAsync').as('generateAsync');

    cy.contains('button', 'Download').click();
    cy.get('@generateAsync').should('have.been.calledOnce');

    cy.then(() => {
      cy.stub(JSZip.prototype, 'file').throws(new Error('zip failure'));
    });
    cy.contains('button', 'Download').click();
    cy.get('@consoleLog').should('have.been.calledWith', 'Error zipping files');
  });

  it('handles unmatched schema or instance selections gracefully', () => {
    cy.get('select')
      .eq(1)
      .then(($select) => {
        const el = $select[0] as HTMLSelectElement;
        el.selectedIndex = -1;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });

    cy.get('select#Examples').then(($select) => {
      const el = $select[0] as HTMLSelectElement;
      el.selectedIndex = -1;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });

    cy.get('select').eq(1).find('option').should('have.length', 0);
  });
});

describe('GettingStarted theme and fetch error handling', () => {
  it('renders in dark mode and logs fetch errors cleanly', () => {
    cy.intercept('GET', '/data/getting-started-examples.json', {
      body: examples,
    });
    cy.readFile(`public${examples[0].file}`).then((body) => {
      cy.intercept('GET', examples[0].file, { body }).as('schema0');
    });
    cy.readFile(`public${examples[0].instances[0].file}`).then((body) => {
      cy.intercept('GET', examples[0].instances[0].file, { body }).as(
        'instance0_0',
      );
    });

    cy.window().then((win) => {
      win.localStorage.setItem('theme', 'dark');
    });

    cy.mount(
      <ThemeProvider enableSystem={false} defaultTheme='dark'>
        <GettingStarted />
      </ThemeProvider>,
    );
    cy.wait(['@schema0', '@instance0_0']);
    cy.get('img[alt="green tick"]').should('be.visible');
    cy.get('pre').eq(0).should('have.css', 'border-color', 'rgb(55, 65, 81)');
    cy.get('pre').eq(1).should('have.css', 'border-color', 'rgb(55, 65, 81)');

    cy.intercept('GET', '/data/getting-started-examples.json', {
      forceNetworkError: true,
    }).as('failedFetch');
    cy.window().then((win) => {
      win.localStorage.removeItem('theme');
      cy.spy(win.console, 'log').as('consoleLog');
    });

    cy.mount(<GettingStarted />);
    cy.wait('@failedFetch');
    cy.get('@consoleLog').should('have.been.calledWith', 'Error: ');
  });
});
