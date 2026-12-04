import React from 'react';
import { getLayout } from '~/components/Sidebar';
import MetaTags from '~/components/MetaTags';
import { SectionContext } from '~/context';
import Faq from '~/components/Faq';
import { Headline1 } from '~/components/Headlines';
import { DocsHelp } from '~/components/DocsHelp';
import NextPrevButton from '~/components/NavigationButtons';

export default function Content() {
  const newTitle = 'FAQ';
  const fileRenderType = 'tsx';

  return (
    <SectionContext.Provider value='docs'>
      <MetaTags
        title={newTitle}
        description="Below you'll find answers to questions we get asked the most about JSON Schema."
      />
      <Headline1>{newTitle}</Headline1>
      <p>
        Below you'll find answers to questions we get asked the most about JSON
        Schema.
      </p>

      <Faq category='general' />
      <NextPrevButton
        prevLabel='Case Studies'
        prevURL='/overview/case-studies'
        nextLabel='Pro Help'
        nextURL='/overview/pro-help'
      />
      <DocsHelp fileRenderType={fileRenderType} />
    </SectionContext.Provider>
  );
}
Content.getLayout = getLayout;
