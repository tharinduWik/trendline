import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function AboutPage() {
  return renderInformationPage(
    'About Trendline',
    'Trendline is an editorially controlled entertainment-news publishing platform for a United States audience.',
    <>
      <h2>Our approach</h2>
      <p>
        Stories move through drafting, review, exact-revision approval and publication. The public
        site reads the immutable published revision, never the current editable draft.
      </p>
      <h2>Launch status</h2>
      <p>
        Corporate identity, ownership disclosures and newsroom contact operations require operator
        approval before a production launch.
      </p>
    </>,
  );
}
