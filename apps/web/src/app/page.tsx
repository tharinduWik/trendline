import type { Metadata } from 'next';
import { publicApiFetch, type HomeData } from '@/lib/public-api';
import { PublicHome } from '@/components/editorial/PublicHome';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Trendline | Entertainment News & Culture',
  description:
    'Human-reviewed entertainment reporting, celebrity news, film, television, music, style and culture.',
  alternates: { canonical: '/' },
};

export default async function HomePage() {
  try {
    const { data } = await publicApiFetch<HomeData>('/home');
    return <PublicHome data={data} />;
  } catch {
    return <PublicHome data={null} />;
  }
}
