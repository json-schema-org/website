import fs from 'fs';

export default async function getStaticMarkdownPaths(path: string) {
  const files = fs.readdirSync(path);
  // A directory with a dedicated index.page.tsx already renders its index.md
  // at the directory URL. Generating an `index` slug as well would export a
  // second, different rendering of the same page (e.g. /draft-07/index.html).
  const hasIndexPage = files.includes('index.page.tsx');
  const paths = files
    .filter((file) => {
      const isMarkdownFile = file.substr(-3) === '.md';
      const isProtected = ['_'].includes(file.substr(0, 1));
      const isHandledByIndexPage = hasIndexPage && file === 'index.md';
      return isMarkdownFile && !isProtected && !isHandledByIndexPage;
    })
    .map((fileName) => ({
      params: {
        slug: fileName.replace('.md', ''),
      },
    }));
  return {
    paths,
    fallback: false,
  };
}
