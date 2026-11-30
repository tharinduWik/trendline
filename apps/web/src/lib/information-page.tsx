import type { ReactNode } from 'react';
import { publicApiFetch, type PublicTaxonomy } from './public-api';
import { InformationPage } from '@/components/editorial/InformationPage';

export async function renderInformationPage(title: string, intro: string, content: ReactNode) {
  const categories = await publicApiFetch<PublicTaxonomy[]>('/categories').catch(() => ({
    data: [],
  }));
  return (
    <InformationPage title={title} intro={intro} categories={categories.data}>
      {content}
    </InformationPage>
  );
}
