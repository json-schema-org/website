import React from 'react';
import useToolsTransform from '~/pages/tools/hooks/useToolsTransform';
import type { JSONSchemaTool } from '~/pages/tools/JSONSchemaTool';
import mockNextRouter, { MockRouter } from '../plugins/mockNextRouterUtils';

const sampleTools: JSONSchemaTool[] = [
  {
    name: 'ajv',
    toolingTypes: ['validator'],
    languages: ['JavaScript', 'TypeScript'],
    license: 'MIT',
  },
  {
    name: 'jsonschema-py',
    toolingTypes: ['validator'],
    languages: ['Python'],
    license: 'MIT',
  },
];

function TestHarness({ tick = 0 }: { tick?: number }) {
  const { numberOfTools, transform, setTransform, resetTransform } =
    useToolsTransform(sampleTools);

  return (
    <div data-tick={tick}>
      <div data-testid='count'>{numberOfTools}</div>
      <div data-testid='languages'>{transform.languages.join(',')}</div>
      <button
        data-testid='filter-python'
        onClick={() => setTransform({ languages: ['Python'] })}
      >
        Filter Python
      </button>
      <button data-testid='reset' onClick={resetTransform}>
        Reset
      </button>
    </div>
  );
}

describe('useToolsTransform', () => {
  let mockRouter: MockRouter & { isReady: boolean };

  beforeEach(() => {
    const baseRouter = mockNextRouter();
    mockRouter = Object.assign(baseRouter, {
      isReady: true,
      pathname: '/tools',
      asPath: '/tools',
      query: {},
    });
  });

  it('syncs transform state when router query and asPath change (e.g. Back/Forward or navbar link)', () => {
    cy.mount(<TestHarness tick={0} />);

    cy.get('[data-testid="count"]').should('have.text', '2');
    cy.get('[data-testid="languages"]').should('have.text', '');

    // Simulate navigating to a filtered URL (e.g. browser Forward or link)
    cy.then(() => {
      mockRouter.query = { languages: 'Python' };
      mockRouter.asPath = '/tools?languages=Python';
      cy.mount(<TestHarness tick={1} />);
    });

    cy.get('[data-testid="count"]').should('have.text', '1');
    cy.get('[data-testid="languages"]').should('have.text', 'Python');

    // Simulate clicking Tools navbar link or browser Back to empty filters
    cy.then(() => {
      mockRouter.query = {
        query: '',
        sortBy: 'name',
        sortOrder: 'ascending',
        groupBy: 'toolingTypes',
        licenses: '',
        languages: '',
        drafts: '',
        toolingTypes: '',
        environments: '',
      };
      mockRouter.asPath =
        '/tools?query=&sortBy=name&sortOrder=ascending&groupBy=toolingTypes&licenses=&languages=&drafts=&toolingTypes=&environments=';
      cy.mount(<TestHarness tick={2} />);
    });

    cy.get('[data-testid="count"]').should('have.text', '2');
    cy.get('[data-testid="languages"]').should('have.text', '');
  });

  it('calls router.push only once when resetTransform is invoked', () => {
    cy.mount(<TestHarness />);
    cy.get('[data-testid="filter-python"]').click();
    cy.get('@routerPush').should('have.been.calledOnce');

    cy.get('[data-testid="reset"]').click();
    cy.get('@routerPush').should('have.been.calledTwice');
  });
});
