import React from 'react';
import { mount } from 'cypress/react18';
import * as nextRouter from 'next/router';
import useToolsTransform from '@/pages/tools/hooks/useToolsTransform';
import type { JSONSchemaTool } from '@/pages/tools/JSONSchemaTool';

const sampleTools: JSONSchemaTool[] = [
  {
    name: 'Ajv',
    toolingTypes: ['validator'],
    languages: ['JavaScript'],
  },
];

function Harness({
  onReady,
}: {
  onReady: (api: ReturnType<typeof useToolsTransform>) => void;
}) {
  const api = useToolsTransform(sampleTools);
  React.useEffect(() => {
    onReady(api);
  });
  return (
    <div>
      <span data-test='query-value'>{api.transform.query}</span>
      <span data-test='sort-by'>{api.transform.sortBy}</span>
      <button
        data-test='update-object'
        onClick={() => api.setTransform({ query: 'ajv' })}
      >
        Update Object
      </button>
      <button
        data-test='update-fn'
        onClick={() =>
          api.setTransform((prev) => ({
            ...prev,
            sortBy: 'license',
          }))
        }
      >
        Update Fn
      </button>
      <button data-test='reset-btn' onClick={() => api.resetTransform()}>
        Reset
      </button>
    </div>
  );
}

function createRouterStub(query: Record<string, any> = {}) {
  return {
    isReady: true,
    push: cy.stub().as('routerPush'),
    replace: cy.stub().as('routerReplace'),
    prefetch: cy.stub().as('routerPrefetch'),
    pathname: '/tools',
    query,
    asPath: '/tools',
    events: {
      on: cy.stub(),
      off: cy.stub(),
      emit: cy.stub(),
    },
  };
}

describe('useToolsTransform', () => {
  it('does not race router.push against initial router.replace on empty query', () => {
    const routerStub = createRouterStub({});
    cy.stub(nextRouter, 'useRouter').returns(routerStub as any);

    mount(
      <React.StrictMode>
        <Harness onReady={() => {}} />
      </React.StrictMode>,
    );

    cy.get('@routerReplace').should('have.been.called');
    cy.get('@routerPush').should('not.have.been.called');
  });

  it('calls router.push once per updateTransform under React.StrictMode', () => {
    const routerStub = createRouterStub({ sortBy: 'name' });
    cy.stub(nextRouter, 'useRouter').returns(routerStub as any);

    mount(
      <React.StrictMode>
        <Harness onReady={() => {}} />
      </React.StrictMode>,
    );

    cy.get('@routerPush').should('not.have.been.called');

    cy.get('[data-test="update-object"]').click();
    cy.get('@routerPush').should('have.been.calledOnce');
    cy.get('[data-test="query-value"]').should('have.text', 'ajv');

    cy.get('@routerPush').invoke('resetHistory');
    cy.get('[data-test="update-fn"]').click();
    cy.get('@routerPush').should('have.been.calledOnce');
    cy.get('[data-test="sort-by"]').should('have.text', 'license');
  });

  it('calls router.push once on resetTransform under React.StrictMode', () => {
    const routerStub = createRouterStub({ query: 'ajv' });
    cy.stub(nextRouter, 'useRouter').returns(routerStub as any);

    mount(
      <React.StrictMode>
        <Harness onReady={() => {}} />
      </React.StrictMode>,
    );

    cy.get('[data-test="reset-btn"]').click();
    cy.get('@routerPush').should('have.been.calledOnce');
    cy.get('[data-test="query-value"]').should('have.text', '');
  });

  it('resets transform when router query transitions from non-empty to empty', () => {
    const routerStub = createRouterStub({ query: 'ajv' });
    const useRouterStub = cy
      .stub(nextRouter, 'useRouter')
      .returns(routerStub as any);

    const { rerender } = (() => {
      let rerenderFn: ((ui: React.ReactNode) => void) | null = null;
      mount(
        <Harness
          onReady={() => {
            /* noop */
          }}
        />,
      ).then(({ rerender }) => {
        rerenderFn = rerender;
      });
      return {
        rerender: (ui: React.ReactNode) => rerenderFn?.(ui),
      };
    })();

    cy.get('[data-test="query-value"]').should('have.text', 'ajv');
    cy.get('@routerPush').should('not.have.been.called');

    cy.then(() => {
      const emptyRouter = {
        ...routerStub,
        query: {},
      };
      useRouterStub.returns(emptyRouter as any);
      rerender(<Harness onReady={() => {}} />);
    });

    cy.get('@routerPush').should('have.been.calledOnce');
    cy.get('[data-test="query-value"]').should('have.text', '');
  });
});
