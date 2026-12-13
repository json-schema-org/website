import React from 'react';
import { getLayout } from '~/components/Sidebar';
import MetaTags from '~/components/MetaTags';
import fs from 'fs';
import matter from 'gray-matter';
import StyledMarkdown from '~/components/StyledMarkdown';
import { Headline1 } from '~/components/Headlines';
import { SectionContext } from '~/context';
import Card from '~/components/Card';
import { DocsHelp } from '~/components/DocsHelp';
import NextPrevButton from '~/components/NavigationButtons';

export async function getStaticProps() {
  const index = fs.readFileSync(
    'pages/specification/release-notes/_index.md',
    'utf-8',
  );
  // const main = fs.readFileSync('pages/draft-05/release-notes.md', 'utf-8');
  const { content: indexContent, data: indexData } = matter(index);
  //  const { content: bodyContent } = matter(main);

  const frontmatter = { ...indexData };
  return {
    props: {
      blocks: {
        index: indexContent,
        //      body: bodyContent,
      },
      frontmatter,
    },
  };
}

export default function ImplementationsPages({
  blocks,
  frontmatter,
}: {
  blocks: any;
  frontmatter: any;
}) {
  const fileRenderType = '_indexmd';
  return (
    <SectionContext.Provider value={null}>
      <MetaTags
        title={`JSON Schema - ${frontmatter.title}`}
        markdown={blocks.index}
      />
      <Headline1>{frontmatter.title}</Headline1>
      <StyledMarkdown markdown={blocks.index} />
      <StyledMarkdown markdown={blocks.body} />
      <div className='w-full lg:w-full grid grid-cols-1 sm:grid-cols-2 gap-6 my-[10px] mx-auto mt-8 mb-6'>
        <Card
          title='Draft 2020-12'
          body='Draft 2020-12 release notes.'
          headerSize='small'
          bodyTextSize='small'
          link='/draft/2020-12/release-notes'
        />
        <Card
          title='Draft 2019-09'
          body='Draft 2019-09 release notes.'
          headerSize='small'
          bodyTextSize='small'
          link='/draft/2019-09/release-notes'
        />
        <Card
          title='Draft 07'
          body='Draft 07 release notes.'
          headerSize='small'
          bodyTextSize='small'
          link='/draft-07/json-schema-release-notes'
        />
        <Card
          title='Draft 06'
          body='Draft 06 release notes.'
          headerSize='small'
          bodyTextSize='small'
          link='/draft-06/json-schema-release-notes'
        />
        <Card
          title='Draft 05'
          body='Draft 05 release notes.'
          headerSize='small'
          bodyTextSize='small'
          link='/draft-05#explanation-for-lack-of-draft-05-meta-schemas'
        />
      </div>
      <NextPrevButton
        prevLabel={frontmatter?.prev?.label}
        prevURL={frontmatter?.prev?.url}
        nextLabel={frontmatter?.next?.label}
        nextURL={frontmatter?.next?.url}
      />
      <DocsHelp fileRenderType={fileRenderType} />
    </SectionContext.Provider>
  );
}
ImplementationsPages.getLayout = getLayout;
