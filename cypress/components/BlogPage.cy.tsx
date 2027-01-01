import React from 'react';
import BlogPage from '~/pages/blog/index.page';
import mockNextRouter, { MockRouter } from '../plugins/mockNextRouterUtils';

const createPost = (
  type: string,
  date: string,
  overrides: {
    slug?: string;
    title?: string;
    frontmatter?: Record<string, any>;
  } = {},
) => ({
  slug: overrides.slug ?? `${type.toLowerCase()}-post`,
  readingMinutes: 1,
  frontmatter: {
    title: overrides.title ?? `${type} post`,
    type,
    date,
    excerpt: `Excerpt of the ${type} post.`,
    cover: '/img/posts/2022/json-schema-in-5-minutes/cover.webp',
    authors: [{ name: 'Ben Hutton', photo: '/img/avatars/benhutton.webp' }],
    ...overrides.frontmatter,
  },
});

const blogPosts = [
  createPost('Engineering', '2024-03-01'),
  createPost('Community', '2024-02-01'),
  createPost('Update', '2024-01-01'),
];

describe('Blog Page', () => {
  let mockRouter: MockRouter;

  beforeEach(() => {
    mockRouter = mockNextRouter();
  });

  it('should show every post when the URL has no type filter', () => {
    cy.mount(<BlogPage blogPosts={blogPosts} />);
    cy.get('section').should('have.length', 3);
  });

  it('should show only the posts of the category in the type query', () => {
    mockRouter.query = { type: 'Engineering' };
    cy.mount(<BlogPage blogPosts={blogPosts} />);
    cy.get('section').should('have.length', 1);
    cy.get('section').should('contain.text', 'Engineering post');
    cy.get('button[value="Engineering"]').should('have.class', 'bg-blue-800');
  });

  it('should support several comma-separated categories', () => {
    mockRouter.query = { type: 'Engineering,Update' };
    cy.mount(<BlogPage blogPosts={blogPosts} />);
    cy.get('section').should('have.length', 2);
    cy.get('section').should('not.contain.text', 'Community post');
  });

  it('should ignore unknown categories in the type query', () => {
    mockRouter.query = { type: 'Unknown,Engineering' };
    cy.mount(<BlogPage blogPosts={blogPosts} />);
    cy.get('section').should('have.length', 1);
    cy.get('section').should('contain.text', 'Engineering post');
  });

  it('should fall back to all posts when type query has no valid categories', () => {
    mockRouter.query = { type: 'Unknown' };
    cy.mount(<BlogPage blogPosts={blogPosts} />);
    cy.get('section').should('have.length', 3);
    cy.get('button[value="All"]').should('have.class', 'bg-blue-800');
  });

  it('should fall back to all posts when type query is not a string', () => {
    mockRouter.query = { type: ['Engineering'] };
    cy.mount(<BlogPage blogPosts={blogPosts} />);
    cy.get('section').should('have.length', 3);
    cy.get('button[value="All"]').should('have.class', 'bg-blue-800');
  });

  it('should toggle category filters and update URL history', () => {
    cy.window().then((win) => {
      cy.stub(win.history, 'replaceState').as('replaceState');
    });
    cy.mount(<BlogPage blogPosts={blogPosts} />);

    cy.get('button[value="Engineering"]').click();
    cy.get('section').should('have.length', 1);
    cy.get('@replaceState').should(
      'have.been.calledWith',
      null,
      '',
      '/blog?type=Engineering',
    );

    cy.get('button[value="Update"]').click();
    cy.get('section').should('have.length', 2);
    cy.get('@replaceState').should(
      'have.been.calledWith',
      null,
      '',
      '/blog?type=Engineering,Update',
    );

    cy.get('button[value="Engineering"]').click();
    cy.get('section').should('have.length', 1);
    cy.get('section').should('contain.text', 'Update post');
    cy.get('@replaceState').should(
      'have.been.calledWith',
      null,
      '',
      '/blog?type=Update',
    );

    cy.get('button[value="Update"]').click();
    cy.get('section').should('have.length', 3);
    cy.get('@replaceState').should('have.been.calledWith', null, '', '/blog');

    cy.get('button[value="Engineering"]').click();
    cy.get('button[value="All"]').click();
    cy.get('section').should('have.length', 3);
    cy.get('button[value="All"]').should('have.class', 'bg-blue-800');
  });

  it('should filter when clicking a category badge inside a post card', () => {
    cy.window().then((win) => {
      cy.stub(win.history, 'replaceState').as('replaceState');
    });
    cy.mount(<BlogPage blogPosts={blogPosts} />);

    cy.contains('section', 'Engineering post')
      .contains('div', /^Engineering$/)
      .click();
    cy.get('section').should('have.length', 1);
    cy.get('button[value="Engineering"]').should('have.class', 'bg-blue-800');
    cy.get('@replaceState').should(
      'have.been.calledWith',
      null,
      '',
      '/blog?type=Engineering',
    );
  });

  it('should rank multi-category matches first and handle category and author edge cases', () => {
    const richPosts = [
      createPost('Engineering', '2024-05-01', {
        slug: 'single-match-newer',
        title: 'Single Match Newer',
        frontmatter: {
          authors: [
            { name: 'Author One', photo: '/img/avatars/benhutton.webp' },
            { name: 'Author Two', photo: '/img/avatars/benhutton.webp' },
          ],
        },
      }),
      createPost('Engineering', '2024-04-01', {
        slug: 'double-match-older',
        title: 'Double Match Older',
        frontmatter: {
          categories: ['Engineering', 'Update'],
          authors: [
            { name: 'Author A', photo: '/img/avatars/benhutton.webp' },
            { name: 'Author B', photo: '/img/avatars/benhutton.webp' },
            { name: 'Author C', photo: '/img/avatars/benhutton.webp' },
          ],
        },
      }),
      createPost('Community', '2024-03-01', {
        slug: 'no-category',
        title: 'No Category Post',
        frontmatter: { type: undefined, date: undefined },
      }),
      createPost('Update', '2024-02-01', {
        slug: 'empty-category',
        title: 'Empty Category Post',
        frontmatter: { categories: [''] },
      }),
    ];

    mockRouter.query = { type: 'Engineering,Update' };
    cy.mount(<BlogPage blogPosts={richPosts} />);
    cy.get('section').should('have.length', 2);
    cy.get('section').first().should('contain.text', 'Double Match Older');
    cy.get('section').first().should('contain.text', 'Author A & Author B...');
    cy.get('section').last().should('contain.text', 'Author One & Author Two');

    cy.get('button[value="All"]').click();
    cy.get('section').should('have.length', 4);
    cy.contains('section', 'Empty Category Post').should(
      'contain.text',
      'Unknown',
    );
  });

  it('should paginate posts across multiple pages', () => {
    const manyPosts = Array.from({ length: 12 }, (_, idx) =>
      createPost(
        'Engineering',
        `2024-01-${String(12 - idx).padStart(2, '0')}`,
        {
          slug: `post-${idx + 1}`,
          title: `Post ${idx + 1}`,
        },
      ),
    );
    cy.mount(<BlogPage blogPosts={manyPosts} />);

    cy.contains('Page 1 of 2').should('be.visible');
    cy.get('section').should('have.length', 10);
    cy.contains('button', 'Previous').should('be.disabled');
    cy.contains('button', 'Next').should('not.be.disabled').click();

    cy.contains('Page 2 of 2').should('be.visible');
    cy.get('section').should('have.length', 2);
    cy.contains('button', 'Next').should('be.disabled');
    cy.contains('button', 'Previous').should('not.be.disabled').click();

    cy.contains('Page 1 of 2').should('be.visible');
    cy.get('section').should('have.length', 10);
  });

  it('should render gracefully when there are no blog posts', () => {
    cy.mount(<BlogPage blogPosts={[]} />);
    cy.get('section').should('have.length', 0);
    cy.contains('Welcome to the JSON Schema Blog!').should('be.visible');
  });
});
