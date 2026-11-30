import { renderInformationPage } from '@/lib/information-page';
export const dynamic = 'force-dynamic';
export default async function PrivacyPage() {
  return renderInformationPage(
    'Privacy policy — pre-launch notice',
    'This development policy describes current data handling and is not a substitute for operator-approved production legal terms.',
    <>
      <h2>Data collected</h2>
      <p>
        Accounts store authentication and profile data. Bookmarks are associated with the
        authenticated account. Newsletter signup stores an email address, consent timestamp and
        unsubscribe foundation.
      </p>
      <h2>Production blocker</h2>
      <p>
        Jurisdiction-specific retention, controller identity, contact details and consumer-rights
        procedures must be approved before launch.
      </p>
    </>,
  );
}
