import React from 'react';
import {
  TableOfContent,
  TableOfContentMarkdown,
} from '~/components/TableOfContentMarkdown';
import { FullMarkdownContext } from '~/context';

const sampleMarkdown = `
# Introduction
Some introductory paragraph text that should not appear in the TOC.

## Getting Started
- List item one
- List item two

### Installation
\`npm install json-schema\`

#### Advanced Setup
> A blockquote that should be hidden.
`;

describe('TableOfContentMarkdown Component', () => {
  it('should render h1 and h2 links by default (depth = 2) and hide h3/h4', () => {
    cy.mount(<TableOfContentMarkdown markdown={sampleMarkdown} />);

    cy.get('a').should('have.length', 2);
    cy.get('a')
      .eq(0)
      .should('have.attr', 'href', '#introduction')
      .and('contain.text', 'Introduction');
    cy.get('a')
      .eq(1)
      .should('have.attr', 'href', '#getting-started')
      .and('contain.text', 'Getting Started');

    cy.contains('Installation').should('not.exist');
    cy.contains('Advanced Setup').should('not.exist');
  });

  it('should hide non-heading markdown elements', () => {
    cy.mount(<TableOfContentMarkdown markdown={sampleMarkdown} depth={4} />);

    cy.contains('Some introductory paragraph text').should('not.exist');
    cy.contains('List item one').should('not.exist');
    cy.contains('npm install json-schema').should('not.exist');
    cy.contains('A blockquote that should be hidden.').should('not.exist');
  });

  it('should render h1 and indented h2 without bullet when depth is 0', () => {
    cy.mount(<TableOfContentMarkdown markdown={sampleMarkdown} depth={0} />);

    cy.get('a').should('have.length', 2);
    cy.get('a')
      .eq(1)
      .should('have.attr', 'href', '#getting-started')
      .and('have.class', 'ml-4')
      .and('not.contain.text', '●');
  });

  it('should render only h1 when depth is 1', () => {
    cy.mount(<TableOfContentMarkdown markdown={sampleMarkdown} depth={1} />);

    cy.get('a').should('have.length', 1);
    cy.get('a')
      .eq(0)
      .should('have.attr', 'href', '#introduction')
      .and('contain.text', 'Introduction');
  });

  it('should include h3 when depth is 3 and hide h4', () => {
    cy.mount(<TableOfContentMarkdown markdown={sampleMarkdown} depth={3} />);

    cy.get('a').should('have.length', 3);
    cy.get('a')
      .eq(2)
      .should('have.attr', 'href', '#installation')
      .and('contain.text', 'Installation');
    cy.contains('Advanced Setup').should('not.exist');
  });

  it('should include h1 through h4 when depth is 4', () => {
    cy.mount(<TableOfContentMarkdown markdown={sampleMarkdown} depth={4} />);

    cy.get('a').should('have.length', 4);
    cy.get('a')
      .eq(3)
      .should('have.attr', 'href', '#advanced-setup')
      .and('contain.text', 'Advanced Setup');
  });

  it('should deduplicate repeated heading hrefs while keeping clean link text', () => {
    const duplicateMarkdown = `
## Overview
## Overview
`;
    cy.mount(<TableOfContentMarkdown markdown={duplicateMarkdown} />);

    cy.get('a').should('have.length', 2);
    cy.get('a').then(($links) => {
      const firstHref = $links.eq(0).attr('href');
      const secondHref = $links.eq(1).attr('href');
      expect(firstHref).to.not.equal(secondHref);
    });
    cy.get('a').eq(0).should('contain.text', 'Overview');
    cy.get('a').eq(1).should('contain.text', 'Overview');
  });
});

describe('TableOfContent Component', () => {
  it('should render nothing when FullMarkdownContext is empty', () => {
    cy.mount(
      <FullMarkdownContext.Provider value=''>
        <TableOfContent />
      </FullMarkdownContext.Provider>,
    );

    cy.contains('Table of Contents').should('not.exist');
  });

  it('should render header and headings from FullMarkdownContext', () => {
    cy.mount(
      <FullMarkdownContext.Provider value={sampleMarkdown}>
        <TableOfContent depth={3} />
      </FullMarkdownContext.Provider>,
    );

    cy.contains('Table of Contents').should('be.visible');
    cy.get('img[alt="menu-icon"]').should('exist');
    cy.get('a').should('have.length', 3);
    cy.get('a').eq(2).should('have.attr', 'href', '#installation');
  });
});
