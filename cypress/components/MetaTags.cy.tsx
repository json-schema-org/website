import React from 'react';
import { HeadManagerContext } from 'next/dist/shared/lib/head-manager-context.shared-runtime';
import MetaTags from '~/components/MetaTags';
import {
  DEFAULT_META_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_SITE_NAME,
  DEFAULT_TWITTER_HANDLE,
  SITE_URL,
} from '~/lib/config';
import {
  extractMetaDescription,
  normalizeTwitterHandle,
  resolveAssetUrl,
  resolvePageUrl,
  stripHeadingFragment,
  toIsoDateString,
} from '~/lib/metaUtils';
import mockNextRouter from '../plugins/mockNextRouterUtils';

describe('metaUtils', () => {
  describe('resolvePageUrl', () => {
    it('resolves root and empty paths to canonical root URL', () => {
      expect(resolvePageUrl()).to.equal(`${SITE_URL}/`);
      expect(resolvePageUrl('/')).to.equal(`${SITE_URL}/`);
    });

    it('strips query parameters and hash fragments from relative paths', () => {
      expect(resolvePageUrl('/tools?query=ajv#validator')).to.equal(
        `${SITE_URL}/tools`,
      );
      expect(resolvePageUrl('blog/posts/intro/?ref=nav#top')).to.equal(
        `${SITE_URL}/blog/posts/intro`,
      );
    });

    it('preserves absolute URLs and strips query/hash fragments', () => {
      expect(
        resolvePageUrl('https://json-schema.org/learn?step=1#section'),
      ).to.equal('https://json-schema.org/learn');
    });
  });

  describe('resolveAssetUrl', () => {
    it('falls back to DEFAULT_OG_IMAGE when assetPath is omitted', () => {
      expect(resolveAssetUrl()).to.equal(`${SITE_URL}${DEFAULT_OG_IMAGE}`);
      expect(resolveAssetUrl('   ')).to.equal(`${SITE_URL}${DEFAULT_OG_IMAGE}`);
    });

    it('resolves relative asset paths and preserves absolute URLs', () => {
      expect(resolveAssetUrl('/img/posts/cover.webp')).to.equal(
        `${SITE_URL}/img/posts/cover.webp`,
      );
      expect(resolveAssetUrl('img/posts/cover.webp')).to.equal(
        `${SITE_URL}/img/posts/cover.webp`,
      );
      expect(resolveAssetUrl('https://cdn.example.com/og.png')).to.equal(
        'https://cdn.example.com/og.png',
      );
    });
  });

  describe('extractMetaDescription', () => {
    it('returns DEFAULT_META_DESCRIPTION when markdown is empty', () => {
      expect(extractMetaDescription()).to.equal(DEFAULT_META_DESCRIPTION);
      expect(extractMetaDescription('   ')).to.equal(DEFAULT_META_DESCRIPTION);
    });

    it('skips frontmatter, headings, code blocks, and extracts clean paragraph text', () => {
      const md = `---
title: Test
---

# Heading Title

\`\`\`json
{ "type": "object" }
\`\`\`

JSON Schema is a [powerful tool](https://json-schema.org) for **validating** \`JSON\` data structures in modern APIs.
`;
      expect(extractMetaDescription(md)).to.equal(
        'JSON Schema is a powerful tool for validating JSON data structures in modern APIs.',
      );
    });

    it('truncates long paragraphs cleanly at a word boundary', () => {
      const longParagraph =
        'JSON Schema enables developers across teams to document, validate, test, and govern complex JSON payloads consistently across microservices and client applications.';
      const result = extractMetaDescription(longParagraph, 80);
      expect(result.length).to.be.at.most(80);
      expect(result.endsWith('...')).to.equal(true);
    });

    it('falls back to default description when no paragraph meets minimum length', () => {
      const md = '# Only Heading\n\nShort.';
      expect(extractMetaDescription(md)).to.equal(DEFAULT_META_DESCRIPTION);
    });

    it('ignores multiline HTML comments and strips inline HTML tags', () => {
      const md = `<!--
multiline comment
that should not appear
-->

<p>JSON Schema supports <strong>rich</strong> validation keywords.</p>`;
      expect(extractMetaDescription(md)).to.equal(
        'JSON Schema supports rich validation keywords.',
      );
    });
  });

  describe('normalizeTwitterHandle', () => {
    it('normalizes handles and X/Twitter profile URLs', () => {
      expect(normalizeTwitterHandle('jsonschema')).to.equal('@jsonschema');
      expect(normalizeTwitterHandle('@jsonschema')).to.equal('@jsonschema');
      expect(normalizeTwitterHandle('https://x.com/jsonschema')).to.equal(
        '@jsonschema',
      );
      expect(
        normalizeTwitterHandle('https://twitter.com/jsonschema/'),
      ).to.equal('@jsonschema');
      expect(normalizeTwitterHandle('')).to.equal(undefined);
      expect(normalizeTwitterHandle(undefined)).to.equal(undefined);
    });
  });

  describe('stripHeadingFragment', () => {
    it('removes heading anchor markers and tidies the remaining whitespace', () => {
      expect(stripHeadingFragment('Specification [#section]')).to.equal(
        'Specification',
      );
      expect(
        stripHeadingFragment('JSON Schema - Specification [#section]'),
      ).to.equal('JSON Schema - Specification');
      expect(stripHeadingFragment('Draft [#draft-2020-12] overview')).to.equal(
        'Draft overview',
      );
    });

    it('leaves titles without a marker unchanged and handles empty input', () => {
      expect(stripHeadingFragment('JSON Schema - Tools')).to.equal(
        'JSON Schema - Tools',
      );
      expect(stripHeadingFragment('Arrays [1, 2] and #hashes')).to.equal(
        'Arrays [1, 2] and #hashes',
      );
      expect(stripHeadingFragment('   ')).to.equal('');
      expect(stripHeadingFragment(undefined)).to.equal('');
    });
  });

  describe('toIsoDateString', () => {
    it('formats valid dates to ISO strings and returns undefined for invalid dates', () => {
      expect(toIsoDateString('2026-07-06')).to.equal(
        '2026-07-06T00:00:00.000Z',
      );
      expect(toIsoDateString('not-a-date')).to.equal(undefined);
      expect(toIsoDateString(undefined)).to.equal(undefined);
    });
  });
});

describe('MetaTags Component', () => {
  const mountWithHeadCapture = (ui: React.ReactElement, asPath = '/') => {
    const headState = {
      elements: [] as React.ReactElement[],
    };
    const router = mockNextRouter();
    router.asPath = asPath;

    const headManager = {
      mountedInstances: new Set(),
      updateHead: (elements: React.ReactElement[]) => {
        headState.elements = elements;
      },
    };

    cy.mount(
      <HeadManagerContext.Provider value={headManager}>
        {ui}
      </HeadManagerContext.Provider>,
    );

    return cy
      .wrap(headState)
      .its('elements')
      .should('have.length.greaterThan', 0);
  };

  const findMeta = (
    elements: React.ReactElement[],
    attrName: 'name' | 'property',
    attrValue: string,
  ) =>
    elements.find(
      (el) => el.type === 'meta' && el.props[attrName] === attrValue,
    );

  it('renders default Open Graph and Twitter Card tags', () => {
    mountWithHeadCapture(<MetaTags />, '/docs').then((elements) => {
      const titleEl = elements.find(
        (el: React.ReactElement) => el.type === 'title',
      );
      expect(titleEl?.props.children).to.equal(DEFAULT_SITE_NAME);

      expect(findMeta(elements, 'name', 'description')?.props.content).to.equal(
        DEFAULT_META_DESCRIPTION,
      );
      expect(findMeta(elements, 'property', 'og:type')?.props.content).to.equal(
        'website',
      );
      expect(
        findMeta(elements, 'property', 'og:site_name')?.props.content,
      ).to.equal(DEFAULT_SITE_NAME);
      expect(
        findMeta(elements, 'property', 'og:title')?.props.content,
      ).to.equal(DEFAULT_SITE_NAME);
      expect(
        findMeta(elements, 'property', 'og:description')?.props.content,
      ).to.equal(DEFAULT_META_DESCRIPTION);
      expect(findMeta(elements, 'property', 'og:url')?.props.content).to.equal(
        `${SITE_URL}/docs`,
      );
      expect(
        findMeta(elements, 'property', 'og:image')?.props.content,
      ).to.equal(`${SITE_URL}${DEFAULT_OG_IMAGE}`);
      expect(
        findMeta(elements, 'property', 'og:image:alt')?.props.content,
      ).to.equal(DEFAULT_SITE_NAME);

      expect(
        findMeta(elements, 'name', 'twitter:card')?.props.content,
      ).to.equal('summary_large_image');
      expect(
        findMeta(elements, 'name', 'twitter:site')?.props.content,
      ).to.equal(DEFAULT_TWITTER_HANDLE);
      expect(
        findMeta(elements, 'name', 'twitter:title')?.props.content,
      ).to.equal(DEFAULT_SITE_NAME);
      expect(
        findMeta(elements, 'name', 'twitter:description')?.props.content,
      ).to.equal(DEFAULT_META_DESCRIPTION);
      expect(
        findMeta(elements, 'name', 'twitter:image')?.props.content,
      ).to.equal(`${SITE_URL}${DEFAULT_OG_IMAGE}`);
      expect(findMeta(elements, 'name', 'robots')).to.equal(undefined);
    });
  });

  it('strips heading anchor markers from the title, Open Graph, Twitter and image alt tags', () => {
    mountWithHeadCapture(
      <MetaTags title='JSON Schema - Specification [#section]' />,
      '/specification',
    ).then((elements) => {
      const titleEl = elements.find(
        (el: React.ReactElement) => el.type === 'title',
      );
      expect(titleEl?.props.children).to.equal('JSON Schema - Specification');
      expect(
        findMeta(elements, 'property', 'og:title')?.props.content,
      ).to.equal('JSON Schema - Specification');
      expect(
        findMeta(elements, 'name', 'twitter:title')?.props.content,
      ).to.equal('JSON Schema - Specification');
      expect(
        findMeta(elements, 'property', 'og:image:alt')?.props.content,
      ).to.equal('JSON Schema - Specification');
      expect(
        findMeta(elements, 'name', 'twitter:image:alt')?.props.content,
      ).to.equal('JSON Schema - Specification');
    });
  });

  it('renders article-specific Open Graph and Twitter Card tags for blog posts', () => {
    mountWithHeadCapture(
      <MetaTags
        title='Introducing: Bowtie'
        description='A new tool for executing JSON Schema implementations'
        image='/img/posts/2022/bowtie-intro/cover.webp'
        type='article'
        publishedTime='2022-11-16'
        authors={['Julian Berman']}
        tags={['Update', 'News']}
        twitterCreator='JulianWasTaken'
      />,
      '/blog/posts/bowtie-intro',
    ).then((elements) => {
      expect(findMeta(elements, 'property', 'og:type')?.props.content).to.equal(
        'article',
      );
      expect(findMeta(elements, 'property', 'og:url')?.props.content).to.equal(
        `${SITE_URL}/blog/posts/bowtie-intro`,
      );
      expect(
        findMeta(elements, 'property', 'og:image')?.props.content,
      ).to.equal(`${SITE_URL}/img/posts/2022/bowtie-intro/cover.webp`);
      expect(
        findMeta(elements, 'property', 'article:published_time')?.props.content,
      ).to.equal('2022-11-16T00:00:00.000Z');
      expect(
        findMeta(elements, 'property', 'article:author')?.props.content,
      ).to.equal('Julian Berman');
      expect(
        findMeta(elements, 'property', 'article:tag')?.props.content,
      ).to.equal('Update');
      expect(
        findMeta(elements, 'name', 'twitter:creator')?.props.content,
      ).to.equal('@JulianWasTaken');
    });
  });

  it('extracts description from markdown fallback and supports noindex', () => {
    mountWithHeadCapture(
      <MetaTags
        title='JSON Schema - Not Found'
        markdown={
          '# Heading\n\nThis is a fallback paragraph extracted cleanly from markdown content.'
        }
        noindex
      />,
      '/404',
    ).then((elements) => {
      expect(
        findMeta(elements, 'property', 'og:description')?.props.content,
      ).to.equal(
        'This is a fallback paragraph extracted cleanly from markdown content.',
      );
      expect(findMeta(elements, 'name', 'robots')?.props.content).to.equal(
        'noindex,nofollow',
      );
    });
  });
});
