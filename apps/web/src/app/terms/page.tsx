import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function TermsPage() {
  return renderInformationPage(
    'Terms of use — pre-launch notice',
    'Formal terms require an approved legal entity, governing law and operator contact information before production.',
    <>
      <h2>Development environment</h2>
      <p>
        Advertisement, membership and newsletter interfaces are demonstrations. No live advertising,
        payment or marketing-email service is active.
      </p>
      <h2>Content</h2>
      <p>
        Published reporting and licensed media remain subject to editorial corrections and rights
        takedowns.
      </p>
    </>,
  );
}
