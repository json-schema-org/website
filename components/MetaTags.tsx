import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import {
  DEFAULT_META_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_SITE_NAME,
  DEFAULT_TWITTER_HANDLE,
} from '~/lib/config';
import {
  extractMetaDescription,
  normalizeTwitterHandle,
  resolveAssetUrl,
  resolvePageUrl,
  stripHeadingFragment,
  toIsoDateString,
} from '~/lib/metaUtils';

export type MetaTagsProps = {
  title?: string;
  description?: string;
  markdown?: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'article';
  url?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  twitterCreator?: string;
  publishedTime?: string | Date;
  authors?: string[];
  tags?: string[];
  noindex?: boolean;
};

/**
 * Renders document title, description, Open Graph, and Twitter Card meta tags.
 * Uses consistent `key` props so page-level MetaTags override Layout defaults cleanly.
 */
export default function MetaTags({
  title,
  description,
  markdown,
  image,
  imageAlt,
  type = 'website',
  url,
  twitterCard = 'summary_large_image',
  twitterCreator,
  publishedTime,
  authors,
  tags,
  noindex = false,
}: MetaTagsProps) {
  const router = useRouter();
  const currentPath = router?.asPath || '/';

  const resolvedTitle = stripHeadingFragment(title) || DEFAULT_SITE_NAME;
  const resolvedDescription =
    description?.trim() ||
    (markdown ? extractMetaDescription(markdown) : DEFAULT_META_DESCRIPTION);
  const resolvedImage = resolveAssetUrl(image || DEFAULT_OG_IMAGE);
  const resolvedImageAlt = imageAlt?.trim() || resolvedTitle;
  const resolvedUrl = resolvePageUrl(url || currentPath);
  const resolvedCreator = normalizeTwitterHandle(twitterCreator);
  const resolvedPublishedTime = toIsoDateString(publishedTime);

  return (
    <Head>
      <title key='title'>{resolvedTitle}</title>
      <meta
        key='description'
        name='description'
        content={resolvedDescription}
      />
      {noindex && (
        <meta key='robots' name='robots' content='noindex,nofollow' />
      )}

      {/* Open Graph */}
      <meta key='og:type' property='og:type' content={type} />
      <meta
        key='og:site_name'
        property='og:site_name'
        content={DEFAULT_SITE_NAME}
      />
      <meta key='og:title' property='og:title' content={resolvedTitle} />
      <meta
        key='og:description'
        property='og:description'
        content={resolvedDescription}
      />
      <meta key='og:url' property='og:url' content={resolvedUrl} />
      <meta key='og:image' property='og:image' content={resolvedImage} />
      <meta
        key='og:image:alt'
        property='og:image:alt'
        content={resolvedImageAlt}
      />

      {type === 'article' && resolvedPublishedTime && (
        <meta
          key='article:published_time'
          property='article:published_time'
          content={resolvedPublishedTime}
        />
      )}
      {type === 'article' &&
        authors
          ?.filter(Boolean)
          .map((author, index) => (
            <meta
              key={`article:author-${index}`}
              property='article:author'
              content={author}
            />
          ))}
      {type === 'article' &&
        tags
          ?.filter(Boolean)
          .map((tag, index) => (
            <meta
              key={`article:tag-${index}`}
              property='article:tag'
              content={tag}
            />
          ))}

      {/* Twitter Card */}
      <meta key='twitter:card' name='twitter:card' content={twitterCard} />
      <meta
        key='twitter:site'
        name='twitter:site'
        content={DEFAULT_TWITTER_HANDLE}
      />
      <meta key='twitter:title' name='twitter:title' content={resolvedTitle} />
      <meta
        key='twitter:description'
        name='twitter:description'
        content={resolvedDescription}
      />
      <meta key='twitter:image' name='twitter:image' content={resolvedImage} />
      <meta
        key='twitter:image:alt'
        name='twitter:image:alt'
        content={resolvedImageAlt}
      />
      {resolvedCreator && (
        <meta
          key='twitter:creator'
          name='twitter:creator'
          content={resolvedCreator}
        />
      )}
    </Head>
  );
}
