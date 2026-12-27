import generateRssFeed from '../../pages/blog/generateRssFeed';
import { readFeedWrites, resetFeedWrites } from '../support/fs-mock';

type FeedPost = {
  slug: string;
  frontmatter: {
    title: string;
    date: string;
    excerpt: string;
    cover: string;
    type?: string;
    authors: { name: string; twitter?: string }[];
  };
};

const post = (
  slug: string,
  title: string,
  date: string,
  type?: string,
  authors: FeedPost['frontmatter']['authors'] = [
    { name: 'Ada Lovelace', twitter: 'ada' },
  ],
): FeedPost => ({
  slug,
  frontmatter: {
    title,
    date,
    excerpt: `${title} excerpt`,
    cover: '/img/cover.webp',
    type,
    authors,
  },
});

const readFeeds = () => {
  const writes = readFeedWrites();
  const rss = writes['./public/rss/feed.xml'];
  const atom = writes['./public/rss/atom.xml'];
  const json = writes['./public/rss/feed.json'];
  expect(rss, 'rss feed').to.be.a('string');
  expect(atom, 'atom feed').to.be.a('string');
  expect(json, 'json feed').to.be.a('string');
  return {
    rss,
    atom,
    json: JSON.parse(json) as {
      items: {
        title?: string;
        tags?: string[];
        author?: { name?: string; url?: string };
      }[];
    },
  };
};

describe('generateRssFeed', () => {
  beforeEach(() => {
    resetFeedWrites();
  });

  it('writes each post type into rss, atom, and json feeds', async () => {
    await generateRssFeed([
      post('older', 'Older', '2023-05-08', 'Case Study'),
      post('newer', 'Newer', '2024-02-01', 'Update'),
    ]);

    const { rss, atom, json } = readFeeds();

    expect(rss).to.include('<category>Case Study</category>');
    expect(rss).to.include('<category>Update</category>');
    expect(rss.indexOf('Newer')).to.be.lessThan(rss.indexOf('Older'));

    expect(atom).to.include('<category label="Case Study" term="Case Study"/>');
    expect(atom).to.include('<category label="Update" term="Update"/>');

    expect(json.items.map((item) => item.tags)).to.deep.equal([
      ['Update'],
      ['Case Study'],
    ]);
  });

  it('omits categories when a post has no type', async () => {
    await generateRssFeed([
      post('typed', 'Typed', '2024-03-01', 'Engineering'),
      post('blank', 'Blank', '2024-02-01', ''),
      post('untyped', 'Untyped', '2024-01-01', undefined, [
        { name: 'No Twitter' },
      ]),
      post('no-authors', 'No Authors', '2023-12-01', 'Community', []),
      {
        slug: 'missing-authors',
        frontmatter: {
          title: 'Missing Authors',
          date: '2023-11-01',
          excerpt: 'none',
          cover: '/img/cover.webp',
          type: 'Opinion',
        },
      },
    ]);

    const { rss, atom, json } = readFeeds();

    expect(rss.match(/<category>[^<]*<\/category>/g)).to.deep.equal([
      '<category>Engineering</category>',
      '<category>Community</category>',
      '<category>Opinion</category>',
    ]);
    expect(atom.match(/<category [^>]*\/>/g)).to.deep.equal([
      '<category label="Engineering" term="Engineering"/>',
      '<category label="Community" term="Community"/>',
      '<category label="Opinion" term="Opinion"/>',
    ]);

    const byTitle = Object.fromEntries(
      json.items.map((item) => [item.title, item.tags]),
    );
    expect(byTitle.Typed).to.deep.equal(['Engineering']);
    expect(byTitle.Blank).to.equal(undefined);
    expect(byTitle.Untyped).to.equal(undefined);
    expect(byTitle['No Authors']).to.deep.equal(['Community']);
    expect(byTitle['Missing Authors']).to.deep.equal(['Opinion']);
    expect(
      json.items.find((item) => item.title === 'Untyped')?.author,
    ).to.deep.equal({
      name: 'No Twitter',
    });
    expect(rss).to.not.include('https://x.com/undefined');
  });
});
