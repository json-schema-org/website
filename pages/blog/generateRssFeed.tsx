import fs from 'fs';
import { Feed, Author, Item } from 'feed';

const SITE_URL = 'https://json-schema.org';

type BlogPostAuthor = {
  name: string;
  twitter?: string;
};

type BlogPostFrontmatter = {
  title?: string;
  date?: string;
  excerpt?: string;
  cover?: string;
  type?: string;
  authors?: BlogPostAuthor[];
};

type BlogPost = {
  slug: string;
  frontmatter: BlogPostFrontmatter;
};

export default async function generateRssFeed(blogPosts: BlogPost[]) {
  const today = new Date();
  const feed = new Feed({
    title: 'JSON Schema Blog RSS Feed',
    description: 'JSON Schema Blog',
    id: `${SITE_URL}/`,
    link: `${SITE_URL}/blog`,
    image: `${SITE_URL}/logo-blue.svg`,
    favicon: `${SITE_URL}/favicon.png`,
    copyright: 'Made with :love: by the JSON Schema team.',
    updated: today,
    generator: 'nextjs',
    feedLinks: {
      rss2: `${SITE_URL}/rss/feed.xml`,
      json: `${SITE_URL}/rss/feed.json`,
      atom: `${SITE_URL}/rss/atom.xml`,
    },
    language: 'en-gb',
  });

  const sortedPosts = [...blogPosts].sort(
    (a, b) =>
      new Date(b.frontmatter.date ?? '').getTime() -
      new Date(a.frontmatter.date ?? '').getTime(),
  );

  sortedPosts.forEach((post) => {
    const authors: Author[] = (post.frontmatter.authors ?? []).map((author) => {
      const link = author.twitter
        ? `https://x.com/${author.twitter}`
        : undefined;
      return {
        name: author.name,
        link,
      };
    });

    const url = `${SITE_URL}/blog/posts/${post.slug}`;
    const type = post.frontmatter.type;
    const cover = post.frontmatter.cover ?? '';
    const published = new Date(post.frontmatter.date ?? '');
    const item: Item = {
      title: post.frontmatter.title ?? '',
      id: url,
      link: url,
      description: post.frontmatter.excerpt,
      // feed's JSON renderer throws when author is an empty array.
      author: authors.length > 0 ? authors : undefined,
      date: published,
      image: {
        url: `${SITE_URL}${cover}`,
      },
      category: type ? [{ name: type, term: type }] : undefined,
      enclosure: {
        url: `${SITE_URL}${cover}`,
        type: 'image',
        length: 15026,
      },
      published,
    };
    feed.addItem(item);
  });
  fs.mkdirSync('./public/rss', { recursive: true });
  fs.writeFileSync('./public/rss/feed.xml', feed.rss2());
  fs.writeFileSync('./public/rss/atom.xml', feed.atom1());
  fs.writeFileSync('./public/rss/feed.json', feed.json1());
}
