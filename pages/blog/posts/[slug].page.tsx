import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { getLayout } from '~/components/SiteLayout';
import StyledMarkdown, {
  TableOfContentMarkdown,
} from '~/components/StyledMarkdown';

import getStaticMarkdownPaths from '~/lib/getStaticMarkdownPaths';
import getStaticMarkdownProps from '~/lib/getStaticMarkdownProps';
import readingTime from 'reading-time';
import { Headline1 } from '~/components/Headlines';
import { SectionContext } from '~/context';
import CarbonAds from '~/components/CarbonsAds';
import Image from 'next/image';
import formatBlogDate from '~/lib/formatBlogDate';

export async function getStaticPaths() {
  return getStaticMarkdownPaths('pages/blog/posts');
}
export async function getStaticProps({ params }: any) {
  const staticProps = await getStaticMarkdownProps(
    { params },
    'pages/blog/posts',
  );
  return {
    props: {
      ...staticProps.props,
      slug: params.slug,
    },
  };
}

export default function StaticMarkdownPage({
  frontmatter,
  content,
  slug,
}: {
  frontmatter: any;
  content: any;
  slug: string;
}) {
  const timeToRead = Math.ceil(readingTime(content).minutes);
  const blogUrl = `https://json-schema.org/blog/posts/${slug}`;

  return (
    <SectionContext.Provider value='blog'>
      <Head>
        <title>{frontmatter.title}</title>
      </Head>
      <div className='max-w-[1400px] mx-auto flex flex-col items-center mt-16 dark:bg-slate-800 dark:slate-700 px-4'>
        <div className='flex flex-col pt-6'>
          {frontmatter.date && (
            <div className='text-center text-sm text-slate-500 mt-16'>
              {formatBlogDate(frontmatter.date, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}{' '}
              &middot; {timeToRead} min read
            </div>
          )}
          <Headline1 attributes={{ className: 'text-center' }}>
            {frontmatter.title || 'NO TITLE!'}
          </Headline1>
        </div>
        <div className='relative flex flex-col lg:flex-row w-full'>
          <div className='flex lg:w-1/4 w-full'>
            <div className='block -mt-2 w-full'>
              <div className='sticky top-[90px] overflow-y-auto h-auto pt-4 w-full items-center lg:items-start flex justify-between flex-row lg:flex-col'>
                <Link
                  href='/blog'
                  className='font-semibold text-sm pb-0 lg:pb-5 text-slate-700 dark:text-slate-300 dark:hover:text-slate-100 hover:text-slate-800 inline-flex flex-row items-center'
                >
                  <Image
                    src='/icons/left-arrow.svg'
                    width={16}
                    height={16}
                    className='h-4 w-4 mr-2'
                    alt='Left arrow icon'
                  />
                  Go back to blog
                </Link>
                <div className='pt-4 lg:border-t border-none lg:border-r border-slate-100'>
                  {(frontmatter.authors || []).map(
                    (author: any, index: number) => {
                      return (
                        <div
                          key={index}
                          className='flex flex-row items-center mb-3 w-full'
                        >
                          <div
                            className='bg-slate-50 h-[44px] w-[44px] rounded-full bg-cover bg-center'
                            style={{ backgroundImage: `url(${author.photo})` }}
                          />
                          <div>
                            <div className='text-sm font-semibold pl-2'>
                              {author.name}
                            </div>
                            {author.twitter && (
                              <a
                                className='block text-sm text-blue-500 font-medium'
                                href={`https://x.com/${author.twitter}`}
                              >
                                @{author.twitter}
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
                <div className='pt-4 pr-4 hidden lg:block w-full'>
                  <div className='uppercase text-xs text-slate-400 mb-4'>
                    on this page
                  </div>
                  <TableOfContentMarkdown markdown={content} depth={0} />
                </div>
                <CarbonAds variant='sidebar' />
              </div>
            </div>
          </div>
          <div className='flex-1 lg:w-3/4 w-full'>
            <div
              className='bg-slate-50  w-full rounded-lg bg-cover mb-10 bg-center min-h-[200px] sm:min-h-[300px] md:min-h-[400px] lg:min-h-[500px]'
              style={{ backgroundImage: `url(${frontmatter.cover})` }}
            />
            <StyledMarkdown markdown={content} />
            <div className='grid grid-cols-1 md:flex flex-wrap justify-center gap-4 mt-12 p-4 border-t border-slate-200 dark:border-slate-600'>
              <span className='text-slate-500 text-center'>
                Share this article:
              </span>

              <a
                href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                  'Check out this blog post : ' + frontmatter.title,
                )}&url=${encodeURIComponent(blogUrl)}`}
                target='_blank'
                rel='noopener noreferrer'
                className='text-blue-500 text-center font-medium hover:underline'
              >
                Share on X
              </a>
              <a
                href={`https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(
                  blogUrl,
                )}&title=${encodeURIComponent(frontmatter.title)}`}
                target='_blank'
                rel='noopener noreferrer'
                className='text-blue-500 text-center font-medium hover:underline'
              >
                Share on LinkedIn
              </a>
            </div>
          </div>
        </div>
      </div>
    </SectionContext.Provider>
  );
}
StaticMarkdownPage.getLayout = getLayout;
