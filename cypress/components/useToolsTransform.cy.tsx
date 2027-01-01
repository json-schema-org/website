import React from 'react';
import useToolsTransform from '~/pages/tools/hooks/useToolsTransform';
import type { JSONSchemaTool } from '~/pages/tools/JSONSchemaTool';
import mockNextRouter, { MockRouter } from '../plugins/mockNextRouterUtils';

const sampleTools: JSONSchemaTool[] = [
  {
    name: 'ajv',
    toolingTypes: ['validator'],
    languages: ['JavaScript', 'TypeScript'],
    environments: ['browser', 'node'],
    supportedDialects: { draft: ['2020-12'] },
    license: 'MIT',
    bowtie: {
      id: 'js-ajv',
      dialects: ['2020-12'],
      badges_urls: { supported_versions: '', compliance: {} },
    },
  },
  {
    name: 'jsonschema-py',
    toolingTypes: ['validator', 'custom-type'],
    languages: ['Python'],
    environments: ['cli'],
    supportedDialects: { draft: ['2020-12', '2019-09'] },
    license: 'Apache-2.0',
  },
  {
    name: 'legacy-tool',
    toolingTypes: ['annotations'],
    languages: ['Ruby'],
    status: 'obsolete',
  },
];

function TestHarness({ tick = 0 }: { tick?: number }) {
  const {
    numberOfTools,
    tools,
    toolsByGroup,
    transform,
    setTransform,
    resetTransform,
  } = useToolsTransform(sampleTools);

  return (
    <div data-tick={tick}>
      <div data-testid='count'>{numberOfTools}</div>
      <div data-testid='names'>{tools.map((t) => t.name).join(',')}</div>
      <div data-testid='groups'>{Object.keys(toolsByGroup).join(',')}</div>
      <div data-testid='languages'>{transform.languages.join(',')}</div>
      <button
        data-testid='filter-python'
        onClick={() => setTransform({ languages: ['Python'] })}
      >
        Filter Python
      </button>
      <button
        data-testid='fn-update'
        onClick={() =>
          setTransform((prev) => ({
            ...prev,
            query: 'ajv',
          }))
        }
      >
        Fn Update
      </button>
      <button
        data-testid='filter-all-fields'
        onClick={() =>
          setTransform({
            query: '',
            toolingTypes: ['validator'],
            environments: ['cli'],
            drafts: ['2019-09'],
            licenses: ['Apache-2.0'],
            showObsolete: 'true',
          })
        }
      >
        Filter All Fields
      </button>
      <button
        data-testid='sort-license-desc'
        onClick={() =>
          setTransform({
            query: '',
            toolingTypes: [],
            environments: [],
            drafts: [],
            licenses: [],
            showObsolete: 'true',
            sortBy: 'license',
            sortOrder: 'descending',
            groupBy: 'none',
          })
        }
      >
        Sort License Desc
      </button>
      <button
        data-testid='sort-bowtie-asc'
        onClick={() =>
          setTransform({
            sortBy: 'bowtie',
            sortOrder: 'ascending',
            groupBy: 'languages',
          })
        }
      >
        Sort Bowtie Asc
      </button>
      <button
        data-testid='sort-bowtie-desc'
        onClick={() =>
          setTransform({
            sortBy: 'bowtie',
            sortOrder: 'descending',
            groupBy: 'toolingTypes',
          })
        }
      >
        Sort Bowtie Desc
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
    mockRouter.push.resetHistory();
    mockRouter.replace.resetHistory();
  });

  it('waits until router.isReady is true before syncing', () => {
    mockRouter.isReady = false;
    cy.mount(<TestHarness tick={0} />).then(({ rerender }) => {
      cy.get('@routerReplace').should('not.have.been.called');

      cy.then(() => {
        mockRouter.isReady = true;
        rerender(<TestHarness tick={1} />);
      });
      cy.get('@routerReplace').should('have.been.calledOnce');
    });
  });

  it('syncs transform state when router query and asPath change (e.g. Back/Forward or navbar link)', () => {
    cy.mount(<TestHarness tick={0} />).then(({ rerender }) => {
      cy.get('[data-testid="count"]').should('have.text', '2');
      cy.get('[data-testid="languages"]').should('have.text', '');

      // Simulate navigating to a filtered URL with array query params
      cy.then(() => {
        mockRouter.query = {
          languages: ['Python'],
          showObsolete: 'true',
          supportsBowtie: 'true',
        };
        mockRouter.asPath =
          '/tools?languages=Python&showObsolete=true&supportsBowtie=true';
        rerender(<TestHarness tick={1} />);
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
        rerender(<TestHarness tick={2} />);
      });

      cy.get('[data-testid="count"]').should('have.text', '2');
      cy.get('[data-testid="languages"]').should('have.text', '');
    });
  });

  it('supports search, filtering, sorting, grouping, and single-push resetTransform', () => {
    cy.mount(<TestHarness />);
    cy.get('[data-testid="filter-python"]').click();
    cy.get('@routerPush').should('have.been.calledOnce');

    cy.get('[data-testid="reset"]').click();
    cy.get('@routerPush')
      .should('have.been.calledTwice')
      .and(
        'have.been.calledWith',
        '/tools?query=&sortBy=name&sortOrder=ascending&groupBy=toolingTypes&licenses=&languages=&drafts=&toolingTypes=&environments=&showObsolete=false&supportsBowtie=false',
        undefined,
        { shallow: true },
      );

    cy.get('[data-testid="fn-update"]').click();
    cy.get('[data-testid="names"]').should('have.text', 'ajv');

    cy.get('[data-testid="filter-all-fields"]').click();
    cy.get('[data-testid="names"]').should('have.text', 'jsonschema-py');

    cy.get('[data-testid="sort-license-desc"]').click();
    cy.get('[data-testid="groups"]').should('have.text', 'none');
    cy.get('[data-testid="names"]').should('contain', 'ajv');

    cy.get('[data-testid="sort-bowtie-asc"]').click();
    cy.get('[data-testid="groups"]').should('contain', 'JavaScript');
    cy.get('[data-testid="names"]').invoke('text').should('match', /^ajv,/);

    cy.get('[data-testid="sort-bowtie-desc"]').click();
    cy.get('[data-testid="groups"]').should('contain', 'custom-type');
    cy.get('[data-testid="names"]').invoke('text').should('match', /,ajv$/);
  });
});
