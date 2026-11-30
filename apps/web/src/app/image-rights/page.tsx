import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function ImageRightsPage() {
  return renderInformationPage(
    'Copyright and image rights',
    'Trendline publishes only media that has completed its documented rights-verification workflow.',
    <>
      <h2>Rights controls</h2>
      <p>
        Every uploaded image begins private and unverified. Rights verification alone does not make
        it public; publication promotion occurs only with an approved article.
      </p>
      <h2>Takedowns</h2>
      <p>
        Administrators can revoke rights and remove the public R2 object immediately while
        preserving the audit record.
      </p>
    </>,
  );
}
