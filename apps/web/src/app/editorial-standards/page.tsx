import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function StandardsPage() {
  return renderInformationPage(
    'Editorial standards',
    'Trendline requires human review, source documentation and rights-cleared media before publication.',
    <>
      <h2>Approval</h2>
      <p>
        AI-assisted, automated and corrected revisions cannot publish without human approval
        matching the exact working version.
      </p>
      <h2>Sources and media</h2>
      <p>
        Editors document sources, verify image rights and retain immutable published snapshots for
        accountability.
      </p>
    </>,
  );
}
