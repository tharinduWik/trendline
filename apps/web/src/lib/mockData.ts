import type { ArticleData } from '../components/editorial/ArticleCard';

const author = {
  id: 'design-system-author',
  name: 'Editorial Staff',
  slug: 'editorial-staff',
};

function fixture(
  id: string,
  title: string,
  categoryName: string,
  categorySlug: string,
  options: Partial<Pick<ArticleData, 'isPremium' | 'isFeatured'>> = {},
): ArticleData {
  return {
    id,
    slug: `design-system-${id}`,
    title,
    summary: 'A sample story used only to demonstrate the internal component library.',
    category: {
      id: `category-${categorySlug}`,
      name: categoryName,
      slug: categorySlug,
    },
    celebrities: [],
    tags: [],
    author,
    heroImage: null,
    isPremium: options.isPremium ?? false,
    isFeatured: options.isFeatured ?? false,
    publishedAt: '2026-01-01T00:00:00.000Z',
    readTimeMinutes: 4,
  };
}

export const mockArticles: ArticleData[] = [
  fixture('art-01', 'Awards season coverage sample', 'Hollywood', 'hollywood', {
    isFeatured: true,
  }),
  fixture('art-02', 'Fashion coverage sample', 'Fashion', 'fashion', { isPremium: true }),
  fixture('art-03', 'Music coverage sample', 'Music', 'music'),
  fixture('art-04', 'Film coverage sample', 'Movies & TV', 'movies-tv'),
  fixture('art-05', 'Celebrity coverage sample', 'Celebrity News', 'celebrity', {
    isPremium: true,
  }),
  fixture('art-06', 'Culture coverage sample', 'Culture', 'culture'),
  fixture('art-07', 'Festival coverage sample', 'Celebrity News', 'celebrity'),
  fixture('art-08', 'Live performance coverage sample', 'Music', 'music'),
];
