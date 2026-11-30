import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function CorrectionsPage() {
  return renderInformationPage(
    'Corrections policy',
    'Trendline preserves the live published revision while a correction is drafted, reviewed and approved.',
    <>
      <h2>Correction workflow</h2>
      <p>
        A proposed correction does not silently alter the public article. The corrected revision
        must complete editorial review before replacing the published snapshot.
      </p>
      <h2>Notices</h2>
      <p>
        When applicable, the canonical article displays its approved correction notice and updated
        date.
      </p>
    </>,
  );
}
